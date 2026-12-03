// Both Hosting sites share these HTTPS database endpoints.
const ZariBusiness = (() => {
  const base = 'https://zari-rice-default-rtdb.asia-southeast1.firebasedatabase.app/zariBusiness/';
  async function request(path, options = {}, token) {
    const url = new URL(base + path + '.json');
    if (token) url.searchParams.set('auth', token);
    const response = await fetch(url, {cache:'no-store', ...options});
    if (!response.ok) throw new Error(response.status === 401 || response.status === 403
      ? 'Access denied. Use the verified mill administrator account.' : 'The service is unavailable. Please try again.');
    return response.json();
  }
  function write(path, data, token) {
    return request(path, {method:'PUT', body:JSON.stringify(data)}, token);
  }
  return {request, write, imagesURL:base + "images.json", ratesURL:base + "rates.json"};
})();
