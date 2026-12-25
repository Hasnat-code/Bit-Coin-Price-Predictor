// LocalStorage persistence layer mirroring users.txt and {username}_prediction_history.txt

const USERS_KEY = 'nq_users_v1';
const HISTORY_PREFIX = 'nq_history_v1_';

const SEED_USERS = {
  jutt: '8712',
  ali: '1287',
  sherry: '102',
};

const SEED_HISTORY_SAMPLE = (username) =>
  `Prediction History of ${username}\n` +
  `${'-'.repeat(60)}\n` +
  `2026-12-06 10:15 | BTC | Prediction: 36,120.40 | Actual: 36,456.94\n` +
  `2026-12-07 11:02 | ETH | Prediction: 2,010.85 | Actual: 2,027.60\n` +
  `2026-12-08 09:40 | SOL | Prediction: 53.80 | Actual: 54.97\n` +
  `2026-12-09 14:22 | AVAX | Prediction: 19.65 | Actual: 20.08\n` +
  `2026-12-10 16:05 | LINK | Prediction: 14.05 | Actual: 14.26\n`;

export function getAllUsersMap() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
      return { ...SEED_USERS };
    }
    return { ...SEED_USERS, ...JSON.parse(raw) };
  } catch {
    return { ...SEED_USERS };
  }
}

export function userExists(username, password) {
  const users = getAllUsersMap();
  return Boolean(username && users[username] !== undefined && users[username] === password);
}

export function userTaken(username) {
  const users = getAllUsersMap();
  return Object.prototype.hasOwnProperty.call(users, username);
}

export function saveUser(username, password) {
  const users = getAllUsersMap();
  users[username] = password;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function readPredictionHistory(username) {
  if (!username) return '';
  const key = `${HISTORY_PREFIX}${username}`;
  const existing = localStorage.getItem(key);
  if (existing !== null) return existing;

  if (Object.prototype.hasOwnProperty.call(SEED_USERS, username)) {
    const seeded = SEED_HISTORY_SAMPLE(username);
    localStorage.setItem(key, seeded);
    return seeded;
  }
  return '';
}

export function logPrediction(username, coinSymbol, predPrice) {
  if (!username) return '';
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const displayDate = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const formattedPred = Number(predPrice).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const newEntry = `${displayDate} | ${coinSymbol} | Prediction: ${formattedPred} | Actual: Pending | pred_date:${todayStr}\n`;
  let current = readPredictionHistory(username);
  if (!current) {
    current = `Prediction History of ${username}\n${'-'.repeat(60)}\n`;
  }
  const updated = current + newEntry;
  localStorage.setItem(`${HISTORY_PREFIX}${username}`, updated);
  return updated;
}

export function clearPredictionHistory(username) {
  if (!username) return false;
  const key = `${HISTORY_PREFIX}${username}`;
  const had = Boolean(localStorage.getItem(key));
  localStorage.setItem(key, '');
  return had;
}
