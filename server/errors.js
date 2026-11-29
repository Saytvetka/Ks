// Ошибка с HTTP-кодом и текстом, который можно показать владельцу на странице.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
