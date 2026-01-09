/**
 * Validation utilities for equipment forms
 */

/**
 * Validates an IPv4 address
 * @param ip - The IP address string to validate
 * @returns true if valid or empty, false otherwise
 */
export function isValidIPAddress(ip: string): boolean {
  if (!ip) return true // Allow empty IP
  const ipRegex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/
  return ipRegex.test(ip)
}

/**
 * IP address validation error message
 */
export const IP_VALIDATION_ERROR = 'Unesite važeću IP adresu (npr. 192.168.1.1)'
