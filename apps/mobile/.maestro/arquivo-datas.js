// America/Sao_Paulo is UTC-3 all year, so 27 hours ago is yesterday there.
const ontem = new Date(Date.now() - 27 * 3600e3).toISOString().slice(0, 10);
output.ontem = ontem;
output.mes = ontem.slice(0, 7);
output.ano = ontem.slice(0, 4);
