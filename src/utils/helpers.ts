import { useCookie } from "@/composable/useCookie"
// StudySmart app title (the consultancy reads this from its theme config)
const appConfig = { app: { title: 'StudySmart' } }

//  IsEmpty
export const isEmpty = (value: unknown): boolean => {
  if (value === null || value === undefined || value === '')
    return true

  return !!(Array.isArray(value) && value.length === 0)
}

//  IsNullOrUndefined
export const isNullOrUndefined = (value: unknown): value is undefined | null => {
  return value === null || value === undefined
}

//  IsEmptyArray
export const isEmptyArray = (arr: unknown): boolean => {
  return Array.isArray(arr) && arr.length === 0
}

//  IsObject
export const isObject = (obj: unknown): obj is Record<string, unknown> =>
  obj !== null && !!obj && typeof obj === 'object' && !Array.isArray(obj)

//  IsToday
export const isToday = (date: Date) => {
  const today = new Date()

  return (
    date.getDate() === today.getDate()
    && date.getMonth() === today.getMonth()
    && date.getFullYear() === today.getFullYear()
  )
}
export const namespaceConfig = (str: string) => `${appConfig.app.title}-${str}`

export const cookieRef = <T>(key: string, defaultValue: T) => {
  return useCookie<T>(namespaceConfig(key), { default: () => defaultValue })
}


//  GetUrlFileExtension
// Signed preview URLs carry the file name in a `name` query param instead of
// the path, so read it from there first and ignore the rest of the query string.
export const getUrlFileExtension = (url: string): string => {
  const [path, query = ''] = url.split('#')[0].split('?')
  const name = new URLSearchParams(query).get('name') || path

  return name.split('/').pop()?.split('.').pop()?.toLowerCase() || ''
}
