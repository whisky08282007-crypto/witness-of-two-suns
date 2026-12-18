// The archive of fallen civilizations.
export function createArchive(records = []) {
  const list = records.slice();
  return {
    add(record) { list.push({ ...record, index: list.length + 1 }); return list[list.length - 1]; },
    list() { return list.slice(); },
    get(i) { return list[i]; },
    get size() { return list.length; },
    toJSON() { return list.slice(); },
  };
}
createArchive.fromJSON = (json) => createArchive(typeof json === 'string' ? JSON.parse(json) : json);
