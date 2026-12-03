// Satu unggahan pada satu waktu; kegagalan tidak memutus antrean.
export function createUploadQueue() {
  let chain = Promise.resolve()
  return (task) => {
    const result = chain.then(task, task)
    chain = result.catch(() => {})
    return result
  }
}
