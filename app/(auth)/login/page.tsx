import { LoginForm } from "@/components/auth/login-form";
import { ProductMark } from "@/components/brand/product-mark";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-muted/30 px-4 py-10">
      <Card className="w-full max-w-md border bg-background">
        <CardHeader>
          <ProductMark />
          <CardTitle className="pt-4">Sign in to HansePort</CardTitle>
          <CardDescription className="max-w-sm leading-6">
            Access the secure HansePort workspace for maritime invoice submissions,
            approvals, documents, and payment authorisation history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </main>
  );
}
