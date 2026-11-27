import canUseDOM from './canUseDOM'

const LOCAL_SERVER_URL = 'http://localhost:3000'

const normalizeServerURL = (value: string) => {
  const url = new URL(value)

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('NEXT_PUBLIC_SERVER_URL must use http or https.')
  }

  return url.origin
}

export const getServerSideURL = () => {
  const configuredURL = process.env.NEXT_PUBLIC_SERVER_URL?.trim()

  if (!configuredURL) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('NEXT_PUBLIC_SERVER_URL is required for production builds.')
    }

    return LOCAL_SERVER_URL
  }

  const serverURL = normalizeServerURL(configuredURL)
  const hostname = new URL(serverURL).hostname

  if (
    process.env.NODE_ENV === 'production' &&
    (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1')
  ) {
    throw new Error('NEXT_PUBLIC_SERVER_URL cannot use localhost in production.')
  }

  return serverURL
}

export const getClientSideURL = () => {
  if (canUseDOM) {
    const protocol = window.location.protocol
    const domain = window.location.hostname
    const port = window.location.port

    return `${protocol}//${domain}${port ? `:${port}` : ''}`
  }

  return getServerSideURL()
}
