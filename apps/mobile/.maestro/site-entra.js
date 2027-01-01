output.site = json(
  http.post("http://localhost:3001/attach/confirm-code", {
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + output.site,
    },
    body: JSON.stringify({ code: output.codigo }),
  }).body,
).sessionToken;
