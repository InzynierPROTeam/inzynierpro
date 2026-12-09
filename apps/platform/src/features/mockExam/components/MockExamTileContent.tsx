import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'

export const MockExamTileContent = () => (
  <>
    <CardContent className="my-auto">
      <CardDescription className="text-current/80">
        Sprawdź swoją wiedzę w egzaminie i przejrzyj historię podejść.
      </CardDescription>
    </CardContent>
    <CardFooter className="*:flex-1">
      <Button
        variant="primary-foreground"
        render={<Link to="/pisemny/egzamin" />}
      >
        Przejdź do egzaminów
      </Button>
    </CardFooter>
  </>
)
