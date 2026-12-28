
type Props = { usersOnline: string[] }

export function OnlineUsers({ usersOnline }: Props) {
  return (
    <div className="w-1/4 bg-gray-800 text-white p-4 hidden md:flex flex-col">
      <h3 className="font-bold mb-4 border-b border-gray-700 pb-2">Online ({usersOnline.length})</h3>
      <ul className="space-y-2 overflow-y-auto">
        {usersOnline.map((u, i) => (
          <li key={i} className="flex items-center gap-2 text-sm">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span> {u}
          </li>
        ))}
      </ul>
    </div>
  )
}
