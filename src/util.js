

export const tryCatch = (func, ifError) => {
  try {
    return [ func(), undefined ];
  } catch (error) {
    return [ undefined, error ]
  }

}