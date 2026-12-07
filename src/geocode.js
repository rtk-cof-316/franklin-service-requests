// Looks up map coordinates for a Franklin street location (OpenStreetMap Nominatim).
// Returns { latitude, longitude }, or null if there's no match or the lookup fails or takes
// too long. It must never stop a case from being submitted.
export async function geocodeFranklinLocation(location) {
  try {
    const query = `${location}, Franklin, NH 03235`
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1&countrycodes=us`,
      { signal: AbortSignal.timeout(5000) }
    )
    const matches = await res.json()
    if (!matches || matches.length === 0) return null
    return { latitude: parseFloat(matches[0].lat), longitude: parseFloat(matches[0].lon) }
  } catch (error) {
    console.error('Geocoding error:', error)
    return null
  }
}
