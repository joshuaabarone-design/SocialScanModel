import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Privacy() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Privacy Policy</CardTitle>
          <CardDescription>Last updated: November 14, 2025</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <section>
            <h2 className="text-xl font-semibold mb-3">Introduction</h2>
            <p className="text-muted-foreground">
              PsyProfile ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and safeguard your information when you use our AI-powered social media analysis tool.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Information We Collect</h2>
            <p className="text-muted-foreground mb-2">When you use PsyProfile, we may collect:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
              <li>Profile information from connected social media accounts (Facebook, LinkedIn)</li>
              <li>Basic profile data: name, email address, profile picture, headline, and location</li>
              <li>Files you upload for analysis (text, documents, CSV files)</li>
              <li>Analysis results and search history</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">How We Use Your Information</h2>
            <p className="text-muted-foreground mb-2">We use the collected information to:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
              <li>Perform AI-powered personality and behavioral analysis</li>
              <li>Generate psychological profiles based on social media data</li>
              <li>Maintain your search history and analysis results</li>
              <li>Improve our analysis algorithms and service quality</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Data Storage and Security</h2>
            <p className="text-muted-foreground">
              Your social media access tokens are stored securely and are never exposed to the frontend of our application. We implement industry-standard security measures to protect your data. Access tokens are automatically refreshed to maintain connectivity without requiring you to re-authenticate frequently.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Third-Party Services</h2>
            <p className="text-muted-foreground mb-2">We integrate with the following third-party services:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
              <li><strong>Facebook</strong>: To access your public profile information</li>
              <li><strong>LinkedIn</strong>: To access your professional profile information</li>
              <li><strong>OpenAI</strong>: To perform AI-powered analysis (your data is processed according to OpenAI's privacy policy)</li>
              <li><strong>Supabase</strong>: For secure configuration storage</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Your Rights and Controls</h2>
            <p className="text-muted-foreground mb-2">You have the right to:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
              <li>Disconnect your social media accounts at any time through the Connections page</li>
              <li>Delete your analysis results and search history</li>
              <li>Request deletion of all your personal data</li>
              <li>Revoke our access to your social media accounts through your Facebook or LinkedIn settings</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Data Retention</h2>
            <p className="text-muted-foreground">
              We retain your data only as long as necessary to provide our services. When you disconnect a social media account, we immediately delete the associated access tokens. Analysis results are stored until you choose to delete them.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Children's Privacy</h2>
            <p className="text-muted-foreground">
              Our service is not intended for users under the age of 18. We do not knowingly collect personal information from children under 18.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Changes to This Policy</h2>
            <p className="text-muted-foreground">
              We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page and updating the "Last updated" date.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Contact Us</h2>
            <p className="text-muted-foreground">
              If you have any questions about this Privacy Policy or our data practices, please contact us through the application or at the email address associated with this service.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
