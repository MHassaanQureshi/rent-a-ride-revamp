export interface PaymentAdapter {
  name: "demo" | "jazzcash" | "easypaisa" | "stripe";
  createCheckout(amount: number, bookingId: string): Promise<{ providerRef: string }>;
  refund?(amount: number, providerRef: string): Promise<{ providerRef: string }>;
}

export const demoAdapter: PaymentAdapter = {
  name: "demo",
  async createCheckout(amount: number, bookingId: string) {
    return { providerRef: `demo-${bookingId}-${Date.now()}` };
  },
};

export const jazzcashAdapter: PaymentAdapter = {
  name: "jazzcash",
  async createCheckout() {
    throw new Error("JazzCash is not configured.");
  },
};

export const easypaisaAdapter: PaymentAdapter = {
  name: "easypaisa",
  async createCheckout() {
    throw new Error("Easypaisa is not configured.");
  },
};

export const stripeAdapter: PaymentAdapter = {
  name: "stripe",
  async createCheckout() {
    throw new Error("Card payments are not configured.");
  },
};
