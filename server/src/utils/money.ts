/** Round to 2 decimals (poisha) to avoid floating-point drift. */
const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Amount in Bangladeshi Taka for messages, e.g. `৳1,250.5`. */
export const taka = (value: number) => `৳${round2(value).toLocaleString('en-IN')}`;
