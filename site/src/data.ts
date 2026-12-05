// Sample data shared by the examples.
export type Person = { id: number; name: string; team: string; score: number; joined: string }

const teams = ["red", "blue", "green", "gold"]
const first = ["Ada", "Grace", "Linus", "Margaret", "Alan", "Barbara", "Dennis", "Edsger", "Frances", "Guido", "Hedy", "Ivan"]
const last = ["Lovelace", "Hopper", "Torvalds", "Hamilton", "Turing", "Liskov", "Ritchie", "Dijkstra", "Allen", "Rossum", "Lamarr", "Sutherland"]

export const makePeople = (n: number): Person[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    name: `${first[i % first.length]} ${last[(i * 5 + 3) % last.length]}`,
    team: teams[i % teams.length]!,
    score: (i * 7919) % 1000,
    joined: new Date(Date.UTC(2020, 0, 1) + ((i * 37) % 1500) * 86_400_000).toISOString().slice(0, 10)
  }))
