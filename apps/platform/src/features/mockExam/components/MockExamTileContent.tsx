import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'

export const MockExamTileContent = () => (
  <>
    <CardContent>
      <CardDescription className="text-current/80">
        Sprawdź swoją wiedzę w egzaminie próbnym i przejrzyj historię podejść.
      </CardDescription>
    </CardContent>
    <CardFooter className="mt-auto *:flex-1">
      <Button
        variant="primary-foreground"
        nativeButton={false}
        render={<Link to="/egzamin-probny" />}
      >
        Przejdź do egzaminów
      </Button>
    </CardFooter>
  </>
)
