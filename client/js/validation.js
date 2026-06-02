
function isEmpty(value) {
  return value === null || value === undefined || value.toString().trim() === "";
}

function isValidEmail(email) {
  if (isEmpty(email)) return false;

  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}

function isValidCost(value) {
  if (isEmpty(value)) return false;

  const num = Number(value);
  return !isNaN(num) && isFinite(num) && num >= 0;
}