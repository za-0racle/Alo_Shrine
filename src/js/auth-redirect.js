export function recoveryRedirect(location) {
  const loopback = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.hostname === '[::1]';
  return `${loopback ? location.origin : 'https://aloshrine.ink'}/admin.html`;
}
