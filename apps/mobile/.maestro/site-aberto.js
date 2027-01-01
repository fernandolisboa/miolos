output.siteAberto = http.get("http://localhost:3001/streak", {
  headers: { Authorization: "Bearer " + output.site },
}).ok;
