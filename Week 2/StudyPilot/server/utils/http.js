import mongoose from 'mongoose';
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function requireId(id) {
  if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) throw new HttpError(400, 'Invalid ID.');
  return id;
}
export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, 'Invalid request fields.');
  return result.data;
}
export function found(value, label) {
  if (!value) throw new HttpError(404, label + ' not found.');
  return value;
}
export function errors(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError || err instanceof SyntaxError)
    return res.status(400).json({ error: 'Invalid request fields.' });
  console.error('[server]', err.name);
  return res.status(500).json({ error: 'Database or server error.' });
}
