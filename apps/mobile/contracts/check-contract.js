/** Every path and method in the snapshot must exist in the OpenAPI document. */
function findBreakingChanges(snapshot, openapi) {
  const problems = [];
  const paths = openapi.paths || {};
  for (const [path, methods] of Object.entries(snapshot.paths)) {
    if (!paths[path]) {
      problems.push(`missing path ${path}`);
      continue;
    }
    for (const method of methods) {
      if (!paths[path][method]) problems.push(`missing ${method.toUpperCase()} ${path}`);
    }
  }
  return problems;
}

module.exports = { findBreakingChanges };
