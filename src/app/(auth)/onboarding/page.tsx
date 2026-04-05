"use client";

import { useRouter } from "next/navigation";
import { useOrganizationList } from "@clerk/nextjs";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { BarChart3, Loader2 } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const { createOrganization, isLoaded } = useOrganizationList();
  const [orgName, setOrgName] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !isLoaded || !createOrganization) return;

    setLoading(true);
    try {
      await createOrganization({ name: orgName.trim() });
      router.push("/dashboard");
    } catch (err) {
      console.error("Failed to create organization:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <BarChart3 className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">Welcome to BookScan</CardTitle>
        <CardDescription>
          Set up your agency to get started with AI-powered book analysis.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="orgName">Agency Name</Label>
            <Input
              id="orgName"
              placeholder="e.g. Smith Insurance Group"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading || !orgName.trim()}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Agency & Continue
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
