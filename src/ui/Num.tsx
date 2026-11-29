/** Renders digits in the mono face and everything else in Nunito, per the type rules. */
export function Num({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\d[\d.,:]*)/).map((part, i) =>
        i % 2 ? (
          <span key={i} className="font-mono">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  )
}
