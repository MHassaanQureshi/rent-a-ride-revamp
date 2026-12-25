import test from "node:test";
import assert from "node:assert/strict";
import * as rules from "@/lib/bookingRules";
import { priceBooking, showAmountIn, toBasePricing, toPriceInput } from "@/lib/pricing";
import { convertFromBase, CURRENCIES } from "@/lib/currency";
import { safeRedirectPath } from "@/lib/safeRedirect";
import { isAllowedVehicleImage, isUploadedImage } from "@/lib/imageValidation";
import { toLocalDateString } from "@/lib/constants";
import { registerSchema, vehicleUpdateSchema } from "@/lib/validation";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";

test("only trips before handover can be cancelled", () => {
  for (const s of ["Booked Waiting for Confirmation", "Booked Waiting for initial Payment", "Accepted Waiting for Delivery"]) assert.equal(rules.canRenterCancel(s), true, s);
  for (const s of ["Delivered", "received", "Active / In Use", "Overdue", "Completed", "cancelled", "Declined"]) assert.equal(rules.canRenterCancel(s), false, s);
});

test("cancelling splits exactly what the renter paid", () => {
  // Rental 10000, 20% from each side, deposit 5000: the renter paid 17000.
  const booking = { totalprice: 10000, paymentState: "held_in_escrow", priceBreakdown: { platformFee: 2000, providerFee: 2000, securityDeposit: 5000 } };
  const split = (percent: number) => {
    const { refund, providerShare, platformShare } = rules.cancellationOutcome(booking, percent);
    assert.equal(refund + providerShare + platformShare, 17000);
    return [refund, providerShare, platformShare];
  };
  assert.deepEqual(split(100), [17000, 0, 0]);
  assert.deepEqual(split(50), [11000, 4000, 2000]);
  assert.deepEqual(split(0), [5000, 8000, 4000]);
  assert.deepEqual(rules.cancellationOutcome({ ...booking, paymentState: "unpaid" }, 100), { refund: 0, providerShare: 0, platformShare: 0, paymentState: "unpaid" });
  assert.equal(rules.cancellationOutcome({ ...booking, paymentState: "released_to_owner" }, 100).paymentState, "released_to_owner");
});

test("20% comes from both sides, and older bookings are unchanged", () => {
  const price = priceBooking({ days: 1, vehicle: { price: 10000, securityDeposit: 5000 } });
  assert.deepEqual([price.platformFee, price.providerFee, price.totalToPay], [2000, 2000, 17000]);
  const booking = { totalprice: price.totalprice, priceBreakdown: price };
  assert.equal(rules.providerPayout(booking), 8000);
  assert.equal(rules.platformEarnings(booking), 4000);
  assert.equal(rules.providerPayout({ ...booking, depositDeduction: { amount: 1000 } }), 9000);
  assert.equal(rules.providerPayout({ totalprice: 448 }), 448);
});

test("only unanswered requests expire", () => {
  const past = new Date(Date.now() - 1000);
  assert.equal(rules.isRequestExpired({ Delivery_status: "Booked Waiting for Confirmation", requestExpiresAt: past }), true);
  assert.equal(rules.isRequestExpired({ Delivery_status: "received", requestExpiresAt: past }), false);
  assert.equal(rules.isRequestExpired({ Delivery_status: "Booked Waiting for Confirmation" }), false);
});

test("renter contact stays hidden until accepted, and chat numbers are masked", () => {
  const b = { email: "a@b.co", phone: "1", address: "x" };
  assert.notEqual(rules.hideRenterContact({ ...b, Delivery_status: "Booked Waiting for Confirmation" }).phone, "1");
  assert.notEqual(rules.hideRenterContact({ ...b, Delivery_status: "Declined" }).email, "a@b.co");
  assert.equal(rules.hideRenterContact({ ...b, Delivery_status: "Accepted Waiting for Delivery" }).phone, "1");
  for (const p of ["03001234567", "0300 123 4567", "+92-300-1234567", "0 3 0 0 1 2 3 4 5 6 7"])
    assert.match(rules.maskPrivateContact(`call ${p} now`), /^call \[phone hidden\] now$/, p);
  assert.match(rules.maskPrivateContact("me (at) mail (dot) com"), /email hidden/);
  assert.equal(rules.maskPrivateContact("from 2026-01-02 to 2026-01-05"), "from 2026-01-02 to 2026-01-05");
  assert.equal(rules.maskPrivateContact("PKR 12000 for 3 days"), "PKR 12000 for 3 days");
});

test("driver fee follows the vehicle, not the request", () => {
  const vehicle = { price: 1000, driverFeePerDay: 200, securityDeposit: 5000 };
  assert.equal(priceBooking({ days: 2, vehicle: { ...vehicle, driverMode: "both" }, driveMode: "with_driver" }).totalprice, 2400);
  assert.equal(priceBooking({ days: 2, vehicle: { ...vehicle, driverMode: "with_driver" }, driveMode: "self_drive" }).totalprice, 2400);
  const self = priceBooking({ days: 2, vehicle: { ...vehicle, driverMode: "self_drive" }, driveMode: "with_driver" });
  assert.equal(self.totalprice, 2000);
  assert.equal(self.totalToPay, 7400);
});

test("every currency is stored in PKR and reopens as typed", () => {
  for (const { code } of CURRENCIES) {
    const typed = { price: 45.5, driverFeePerDay: 10, securityDeposit: 99.99 };
    const p = toBasePricing(typed, code);
    assert.deepEqual(p.errors, {}, code);
    assert.equal(toPriceInput(p).price.amount, 45.5);
    assert.equal(toPriceInput(p).price.currency, code);
    assert.ok(Math.abs(convertFromBase(p.base.price!, code) - 45.5) < 0.01, code);
  }
  assert.equal(toBasePricing({ price: 50 }, "USD").base.price, 13900);
  assert.equal(toBasePricing({ price: 50 }, "PKR").base.price, 50);
  assert.equal(toBasePricing({ price: 50 }).base.price, 50);
  assert.ok(toBasePricing({ price: 900000 }, "USD").errors.price);
});

test("the vehicle schemas keep the chosen currency and refuse unknown ones", () => {
  assert.equal(vehicleUpdateSchema.parse({ price: 5, inputCurrency: "USD" }).inputCurrency, "USD");
  assert.equal(vehicleUpdateSchema.safeParse({ inputCurrency: "XXX" }).success, false);
});

test("login cannot redirect to another site", () => {
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "/\t/evil.com", "javascript:alert(1)", ""])
    assert.equal(safeRedirectPath(bad), "/listing", bad);
  assert.equal(safeRedirectPath("/dashboard/user?x=1#a"), "/dashboard/user?x=1#a");
});

test("images must be real uploads or trusted hosts", () => {
  assert.equal(isUploadedImage(PNG), true);
  for (const bad of ["https://evil.com/a.png", "//evil.com/a.png", "data:image/svg+xml;base64,PHN2Zz4=", "data:image/png;base64,PHNjcmlwdD4="]) {
    assert.equal(isUploadedImage(bad), false, bad);
    assert.equal(isAllowedVehicleImage(bad), false, bad);
  }
  assert.equal(isAllowedVehicleImage("/cars/a.png"), true);
  assert.equal(isAllowedVehicleImage("/../secret.png"), false);
  assert.equal(isAllowedVehicleImage("https://res.cloudinary.com.evil.com/a.png"), false);
});

test("calendar dates do not shift by timezone", () => {
  assert.equal(toLocalDateString(new Date(2026, 0, 5)), "2026-01-05");
});

test("short passwords are refused", () => {
  const r = registerSchema.safeParse({ name: "Test", email: "t@example.com", password: "1234567", phone: "03001234567" });
  assert.ok(!r.success && r.error.issues.some((i) => i.path[0] === "password"));
});

test("demo payment is off in production unless switched on", () => {
  const env = process.env as Record<string, string | undefined>;
  const saved = [env.NODE_ENV, env.NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED];
  env.NODE_ENV = "production"; delete env.NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED;
  assert.equal(rules.isDemoPaymentEnabled(), false);
  env.NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED = "true"; assert.equal(rules.isDemoPaymentEnabled(), true);
  env.NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED = "false"; env.NODE_ENV = "development"; assert.equal(rules.isDemoPaymentEnabled(), false);
  env.NODE_ENV = saved[0]; if (saved[1] === undefined) delete env.NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED; else env.NEXT_PUBLIC_PAYMENTS_DEMO_ENABLED = saved[1];
});

test("switching currency back and forth keeps the typed price", () => {
  const typed = { value: "112", currency: "PKR" as const };
  assert.equal(showAmountIn(typed, "USD"), "0.4");
  assert.equal(showAmountIn(typed, "PKR"), "112");
  assert.equal(showAmountIn({ value: "", currency: "PKR" }, "USD"), "");
});
