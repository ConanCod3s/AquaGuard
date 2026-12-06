// MVP display limits, not species-specific aquarium care guidance.
// Temperature is checked in Fahrenheit, matching Firestore storage.
export function getTankStatus(tank) {
  const { temperature, ph, ammonia } = tank;
  const invalidReadings = ![temperature, ph, ammonia].every(Number.isFinite);
  const abnormalReadings =
    temperature < 72 || temperature > 82 ||
    ph < 6.5 || ph > 8.5 ||
    ammonia < 0 || ammonia >= 0.25;

  return tank.status === "Warning" || invalidReadings || abnormalReadings
    ? "Warning"
    : "Normal";
}
