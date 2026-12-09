let cachedData = null;

export async function fetchSiteData() {
  if (cachedData) {
    return cachedData;
  }
  const response = await fetch("./data/practices.json");
  if (!response.ok) {
    throw new Error(`Не удалось загрузить данные (${response.status})`);
  }
  cachedData = await response.json();
  return cachedData;
}

export async function getPractices() {
  const data = await fetchSiteData();
  return Array.isArray(data.practices) ? data.practices : [];
}

export async function getFaq() {
  const data = await fetchSiteData();
  return Array.isArray(data.faq) ? data.faq : [];
}
