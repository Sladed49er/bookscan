import Link from "next/link";
import { BarChart3 } from "lucide-react";

export function MarketingFooter() {
  return (
    <footer className="border-t bg-muted/30">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <Link href="/" className="flex items-center gap-2 mb-3">
              <BarChart3 className="h-5 w-5 text-primary" />
              <span className="font-bold">BookScan</span>
            </Link>
            <p className="text-sm text-muted-foreground">
              AI-powered book of business intelligence for insurance agencies.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-3">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/pricing" className="hover:text-foreground transition-colors">
                  Pricing
                </Link>
              </li>
              <li>
                <Link href="/sign-up" className="hover:text-foreground transition-colors">
                  Get Started
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-3">Features</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>Cross-Sell Detection</li>
              <li>Coverage Gap Analysis</li>
              <li>Retention Intelligence</li>
              <li>Carrier Concentration</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-3">Integration</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>CSV Upload</li>
              <li>REST API</li>
              <li>Any Source System</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t text-center text-sm text-muted-foreground">
          &copy; {new Date().getFullYear()} BookScan. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
