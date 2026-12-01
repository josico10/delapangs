export const DEFAULT_OPEN_HOUR = 7;
export const DEFAULT_CLOSE_HOUR = 22;
export const DEFAULT_LAMP_HOUR = 17;

export function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function isValidIsoDate(dateStr) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(dateStr || ""));
}

export function isWeekendDate(dateStr) {
  if (!isValidIsoDate(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 || day === 6;
}

export function formatDateId(dateStr) {
  if (!isValidIsoDate(dateStr)) return dateStr || "-";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatHour(h) {
  return `${String(Number(h)).padStart(2, "0")}:00`;
}

export function getHourRate(court, dateStr, hour) {
  const weekend = isWeekendDate(dateStr);
  const lampStart = Number(court?.lampStartHour ?? DEFAULT_LAMP_HOUR);
  const isNight = Number(hour) >= lampStart;

  if (weekend) {
    return {
      isWeekend: true,
      isNight,
      rate: Number(isNight ? court?.weekendNightPrice ?? 0 : court?.weekendDayPrice ?? 0),
    };
  }
  return {
    isWeekend: false,
    isNight,
    rate: Number(isNight ? court?.weekdayNightPrice ?? 0 : court?.weekdayDayPrice ?? 0),
  };
}

export function calculateBookingPrice(court, dateStr, startHour, endHour) {
  const start = Number(startHour);
  const end = Number(endHour);
  if (!court || !Number.isInteger(start) || !Number.isInteger(end) || end <= start) {
    return {
      duration: 0,
      total: 0,
      dayHours: 0,
      nightHours: 0,
      daySubtotal: 0,
      nightSubtotal: 0,
      isWeekend: isWeekendDate(dateStr),
      breakdown: [],
    };
  }

  let dayHours = 0;
  let nightHours = 0;
  let daySubtotal = 0;
  let nightSubtotal = 0;
  const breakdown = [];

  for (let h = start; h < end; h += 1) {
    const info = getHourRate(court, dateStr, h);
    if (info.isNight) {
      nightHours += 1;
      nightSubtotal += info.rate;
    } else {
      dayHours += 1;
      daySubtotal += info.rate;
    }
    breakdown.push({ hour: h, ...info });
  }

  return {
    duration: end - start,
    total: daySubtotal + nightSubtotal,
    dayHours,
    nightHours,
    daySubtotal,
    nightSubtotal,
    isWeekend: isWeekendDate(dateStr),
    breakdown,
  };
}
