export async function fetchFreeGames() {
  const res = await fetch('https://www.cheapshark.com/api/1.0/deals?upperPrice=0')
  const data = await res.json()

  return data.slice(0, 5).map((game: any) => ({
    title: game.title,
    platform: 'steam',
    image: game.thumb,
    original_price: `₹${game.normalPrice}`,
    free_end: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
  }))
}