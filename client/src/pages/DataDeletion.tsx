import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function DataDeletion() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl">Data Deletion Instructions</CardTitle>
          <CardDescription>How to delete your data from PsyProfile</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <section>
            <h2 className="text-xl font-semibold mb-3">Overview</h2>
            <p className="text-muted-foreground">
              We respect your right to control your personal data. This page explains how you can delete your data from PsyProfile, including social media connections, analysis results, and all associated information.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">What Data Can Be Deleted</h2>
            <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
              <li><strong>Social Media Connections</strong>: Your connected Facebook or LinkedIn accounts and their access tokens</li>
              <li><strong>Profile Data</strong>: Cached profile information (name, email, profile picture, headline, location)</li>
              <li><strong>Analysis Results</strong>: All personality profiles and behavioral analyses we've generated</li>
              <li><strong>Search History</strong>: Records of your previous searches and analyses</li>
              <li><strong>Uploaded Files</strong>: Any files you've uploaded for analysis</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Method 1: Delete Data Through the App</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Disconnect Social Media Accounts:</h3>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-4">
                  <li>Go to the Connections page in the app</li>
                  <li>Click the delete button next to any connected account</li>
                  <li>This immediately removes your access tokens and profile data</li>
                </ol>
                <Link href="/connections">
                  <Button className="mt-3" data-testid="button-goto-connections">
                    Go to Connections Page
                  </Button>
                </Link>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Delete Analysis Results:</h3>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-4">
                  <li>Go to the Search History page</li>
                  <li>Click the delete button next to any result you want to remove</li>
                  <li>This permanently deletes that analysis and all associated data</li>
                </ol>
                <Link href="/history">
                  <Button className="mt-3" data-testid="button-goto-history">
                    Go to Search History
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Method 2: Revoke Access Through Social Media Platforms</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">Facebook:</h3>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-4">
                  <li>Go to Facebook Settings → Security and Login → Apps and Websites</li>
                  <li>Find "PsyProfile" in the list</li>
                  <li>Click "Remove" to revoke access</li>
                  <li>This prevents us from accessing your Facebook data</li>
                </ol>
              </div>

              <div>
                <h3 className="font-semibold mb-2">LinkedIn:</h3>
                <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-4">
                  <li>Go to LinkedIn Settings → Data Privacy → Permitted Services</li>
                  <li>Find "PsyProfile" in the list</li>
                  <li>Click "Revoke access"</li>
                  <li>This prevents us from accessing your LinkedIn data</li>
                </ol>
              </div>
            </div>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Method 3: Request Complete Data Deletion</h2>
            <p className="text-muted-foreground mb-3">
              If you want to delete all your data from our systems, or if you need assistance with data deletion, please contact us with:
            </p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
              <li>Your name or username</li>
              <li>The email address associated with your account (if applicable)</li>
              <li>The social media platforms you connected (Facebook, LinkedIn)</li>
              <li>A clear statement that you want your data deleted</li>
            </ul>
            <p className="text-muted-foreground mt-3">
              We will process your deletion request within 30 days and confirm when your data has been removed from our systems.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">What Happens After Deletion</h2>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
              <li>Your access tokens are immediately invalidated and deleted</li>
              <li>We can no longer access your social media profiles</li>
              <li>All cached profile data is permanently removed</li>
              <li>Analysis results and search history are deleted</li>
              <li>Any uploaded files are removed from our servers</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Data Retention</h2>
            <p className="text-muted-foreground">
              Please note that some data may be retained in backup systems for up to 30 days after deletion for technical and security purposes. After this period, all your data is permanently and irretrievably deleted.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">Questions or Concerns</h2>
            <p className="text-muted-foreground">
              If you have any questions about data deletion or need assistance, please contact us through the application or at the email address associated with this service.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
