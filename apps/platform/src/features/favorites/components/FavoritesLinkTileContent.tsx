import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Button } from '@inzpro/ui/components/button'
import { CardContent, CardDescription, CardFooter } from '@inzpro/ui/components/card'
import { Link } from '@tanstack/react-router'
import type React from 'react'

type FavoritesLinkTileContentProps = { documentId?: ReferenceDocumentId }

export const FavoritesLinkTileContent: React.FC<FavoritesLinkTileContentProps> = ({
  documentId,
}) => (
  <>
    <CardContent className="my-auto">
      <CardDescription>
        Przejrzyj pytania oznaczone gwiazdką albo ucz się ich w sesji.
      </CardDescription>
    </CardContent>
    <CardFooter className="*:flex-1">
      <Button
        variant="border-primary"
        render={
          documentId === undefined ? (
            <Link to="/pisemny/ulubione" />
          ) : (
            <Link
              to="/pisemny/kategoria/$id/ulubione"
              params={{ id: documentId }}
            />
          )
        }
      >
        Zobacz ulubione
      </Button>
    </CardFooter>
  </>
)
