// Minimal `stream` for the browser bundle. It is CommonJS on purpose: jws (reached
// through jsonwebtoken <- PgJWTPlugin) runs `util.inherits(X, require("stream"))` at
// import time, so the module itself must be the Stream constructor, as in Node.
const { EventEmitter } = require("events");

function inherit(Child, Parent) {
  Object.setPrototypeOf(Child.prototype, Parent.prototype);
  Object.setPrototypeOf(Child, Parent);
}

function Stream(options) {
  EventEmitter.call(this, options);
}
inherit(Stream, EventEmitter);
Stream.prototype.pipe = function pipe(destination) {
  return destination;
};

function subclass(name) {
  const Child = { [name]: function (options) { Stream.call(this, options); } }[name];
  inherit(Child, Stream);
  return Child;
}

module.exports = Stream;
Stream.Stream = Stream;
for (const name of ["Readable", "Writable", "Duplex", "Transform", "PassThrough"]) {
  Stream[name] = subclass(name);
}
