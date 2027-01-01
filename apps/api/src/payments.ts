export type PaymentProvider = {
  createPayment(input: {
    orderId: string;
    amount: string;
    currency: string;
  }): Promise<{ id: string; status: string }>;
};

export class MockPaymentProvider implements PaymentProvider {
  async createPayment(input: { orderId: string; amount: string; currency: string }) {
    return {
      id: `mock_${input.orderId}`,
      status: 'paid',
    };
  }
}

export const paymentProvider: PaymentProvider = new MockPaymentProvider();
