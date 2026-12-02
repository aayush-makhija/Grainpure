export function fixtureUser(overrides: Record<string, unknown> = {}) {
  return {
    id: crypto.randomUUID(),
    name: "Test User",
    email: "user@example.test",
    role: "BROKER",
    active: true,
    ...overrides,
  };
}

export function fixtureCustomer(overrides: Record<string, unknown> = {}) {
  return {
    id: crypto.randomUUID(),
    name: "Test Customer",
    isSelfCustomer: false,
    active: true,
    ...overrides,
  };
}

export function fixtureProduct(overrides: Record<string, unknown> = {}) {
  return {
    id: crypto.randomUUID(),
    name: "Rice",
    unit: "KG",
    unitPrice: "100.00",
    active: true,
    ...overrides,
  };
}
