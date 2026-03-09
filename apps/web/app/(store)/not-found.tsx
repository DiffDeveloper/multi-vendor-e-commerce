import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function StoreNotFound() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Page not found</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">The requested storefront page does not exist.</p>
        <Button asChild>
          <Link href="/catalog">Back to catalog</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
