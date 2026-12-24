// Servers usually run in UTC, so bill dates must be computed in IST explicitly;
// otherwise bills created between 00:00 and 05:30 IST get yesterday's date.
const IST_DATE_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
});

function istISODate(date = new Date()) {
  return IST_DATE_FORMAT.format(date);
}

function istISODateAfterDays(days, from = new Date()) {
  const [y, m, d] = istISODate(from).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().split('T')[0];
}

module.exports = { istISODate, istISODateAfterDays };
