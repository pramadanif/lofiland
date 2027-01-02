// The 12 Days of Flurry run Dec 13-24. Everywhere that names them asks here,
// so once they are over the park stops advertising a date that has passed.
// 0..11 during the event, null on any other day of the year.
export function flurryDay(now = new Date()) {
  const day = now.getMonth() === 11 ? now.getDate() - 13 : -1;
  return day >= 0 && day < 12 ? day : null;
}
