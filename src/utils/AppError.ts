class AppError extends Error {
  statusCode: number;
  errors?: { field: string; message: string }[] | undefined;

  constructor(
    message: string,
    statusCode: number,
    errors?: { field: string; message: string }[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export default AppError;
