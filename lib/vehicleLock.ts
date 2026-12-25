import Vehicle from "@/models/vehicle";

const LOCK_MS = 15_000;

/**
 * Runs `task` while holding a short lock on one vehicle, so two renters cannot both
 * pass the date check and book the same days. A crashed holder expires on its own.
 */
export async function withVehicleLock<T>(vehicleId: string, task: () => Promise<T>): Promise<T> {
  const deadline = Date.now() + 5_000;
  for (;;) {
    const now = new Date();
    const until = new Date(now.getTime() + LOCK_MS);
    const claimed = await Vehicle.findOneAndUpdate(
      { _id: vehicleId, $or: [{ bookingLockUntil: null }, { bookingLockUntil: { $lte: now } }] },
      { $set: { bookingLockUntil: until } },
      { new: true, timestamps: false }
    );
    if (claimed) {
      try {
        return await task();
      } finally {
        await Vehicle.updateOne(
          { _id: vehicleId, bookingLockUntil: until },
          { $unset: { bookingLockUntil: 1 } },
          { timestamps: false }
        ).catch(() => undefined);
      }
    }
    if (Date.now() > deadline) throw new Error("VEHICLE_BUSY");
    await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 100));
  }
}
