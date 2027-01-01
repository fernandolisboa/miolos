const mail = json(http.get("http://localhost:3001/__local/mail").body);
output.codigo = /\d{8}/.exec(mail.text)[0];
