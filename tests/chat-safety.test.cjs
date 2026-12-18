const test = require("node:test");
const assert = require("node:assert/strict");
const safety = require("../scripts/chat-safety.js");

test("detecta contatos comuns e preserva dados de negócio", () => {
  for (const text of [
    "Meu e-mail é teste@exemplo.com",
    "teste arroba exemplo ponto com",
    "WhatsApp: (11) 99999-1234",
    "Me chame no WhatsApp",
    "11987654321",
    "987654321",
    "11 9 8 7 6 5 4 3 2 1",
    "Meu telefone é 1234567",
    "nove oito sete seis cinco quatro três dois",
    "Rua Palmoli Silva 22",
    "contato @ exemplo . com",
    "@empresa",
    "https://exemplo.com",
    "Rua das Flores, 123",
  ]) assert.equal(safety.containsContact(text), true, text);

  for (const text of [
    "Vamos alinhar o prazo de entrega.",
    "CNPJ 12.345.678/0001-90",
    "CNPJ 11222333000181",
    "Entrega em 16/12/2026",
    "Valor de R$ 12345678",
    "O valor é R$ 2.000,00.",
    "Integração com WhatsApp Business",
  ]) assert.equal(safety.containsContact(text), false, text);
});

test("aplica advertências e suspensões em sequência", () => {
  let entry;
  let now = 1000;
  const hour = 3600000;
  entry = safety.registerViolation(entry, now);
  assert.equal(entry.count, 1);
  entry = safety.registerViolation(entry, now);
  assert.equal(entry.count, 2);
  entry = safety.registerViolation(entry, now);
  assert.equal(entry.until, now + 3 * hour);
  assert.deepEqual(safety.registerViolation(entry, now + 1), entry);
  now = entry.until;
  entry = safety.registerViolation(entry, now);
  assert.equal(entry.until, now + 5 * 24 * hour);
  entry = safety.registerViolation(entry, entry.until);
  assert.equal(entry.permanent, true);
  assert.equal(safety.activeBan(entry, Number.MAX_SAFE_INTEGER), true);
});

test("identifica contratos com as duas assinaturas", () => {
  assert.equal(safety.isSigned({ status: "pending", signatures: { publicador: {} } }), false);
  assert.equal(safety.isSigned({
    status: "closed", signatures: { publicador: {}, proponente: {} },
  }), true);
});

test("contatos exigem contrato assinado e pagamento integral confirmado", () => {
  const contract = { status: "closed", signatures: { publicador: {}, proponente: {} } };
  const payment = { state: { items: [{ amount: 100, paid: 100, refunded: 0 }] } };
  assert.equal(safety.canShareContacts(contract, null), false);
  assert.equal(safety.canShareContacts({ ...contract, status: "pending" }, payment), false);
  assert.equal(safety.canShareContacts(contract, payment), true);
  payment.state.items[0].refunded = 1;
  assert.equal(safety.canShareContacts(contract, payment), false);
  payment.state.items[0].refunded = 0;
  payment.state.dispute = {};
  assert.equal(safety.canShareContacts(contract, payment), false);
});
