function appUrl(path) {
  const cleanPath = String(path).replace(/^\/+/, "");
  const isGitHubRepo = window.location.pathname.startsWith("/Booking-Management-Frontend");
  const prefix = isGitHubRepo ? "/Booking-Management-Frontend/" : "/";
  return `${prefix}${cleanPath}`;
}