import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { AppHeader } from "@/components/AppHeader";
import { Loader2, Trash2, Facebook, Linkedin, ShieldCheck, ExternalLink } from "lucide-react";
import type { SocialConnection } from "@shared/schema";

export default function Connections() {
  const { toast } = useToast();

  // Handle OAuth callback success/error from query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const success = params.get('success');
    const error = params.get('error');

    if (success) {
      const messages: Record<string, string> = {
        facebook_connected: 'Facebook account connected successfully!',
        linkedin_connected: 'LinkedIn account connected successfully!',
      };
      toast({
        title: "Connection Successful",
        description: messages[success] || "Your account has been connected.",
      });
      // Clean URL
      window.history.replaceState({}, '', '/connections');
      queryClient.invalidateQueries({ queryKey: ["/api/social-connections"] });
    }

    if (error) {
      const messages: Record<string, string> = {
        facebook_auth_failed: 'Facebook authorization failed. Please try again.',
        linkedin_auth_failed: 'LinkedIn authorization failed. Please try again.',
        no_code: 'No authorization code received from provider.',
        invalid_state: 'Security validation failed. Please try again.',
        facebook_connection_failed: 'Failed to complete Facebook connection.',
        linkedin_connection_failed: 'Failed to complete LinkedIn connection.',
      };
      toast({
        title: "Connection Failed",
        description: messages[error] || "Failed to connect your account.",
        variant: "destructive",
      });
      // Clean URL
      window.history.replaceState({}, '', '/connections');
    }
  }, [toast]);

  const { data: connections, isLoading } = useQuery<SocialConnection[]>({
    queryKey: ["/api/social-connections"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/social-connections/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-connections"] });
      toast({
        title: "Connection removed",
        description: "Social media account has been disconnected.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to remove connection",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getPlatformIcon = (platformName: string) => {
    switch (platformName.toLowerCase()) {
      case "facebook":
        return <Facebook className="h-5 w-5" />;
      case "linkedin":
        return <Linkedin className="h-5 w-5" />;
      default:
        return null;
    }
  };

  const handleFacebookConnect = () => {
    window.location.href = '/auth/facebook';
  };

  const handleLinkedInConnect = () => {
    window.location.href = '/auth/linkedin';
  };

  const isConnected = (platform: string) => {
    return connections?.some(c => c.platform.toLowerCase() === platform.toLowerCase());
  };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader title="Connections" showBack showNav={false} />

      <main className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" data-testid="heading-connections">
            Social Media Connections
          </h1>
          <p className="text-muted-foreground">
            Connect your social media accounts to allow the agent to analyze profile data for psychological profiling
          </p>
        </div>

        <Card className="p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="text-xl font-semibold">Connect Your Accounts</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Click a button below to securely log in through the official platform. 
            Your password is entered directly on Facebook or LinkedIn - we never see it.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button
              variant={isConnected('facebook') ? "secondary" : "outline"}
              className="h-14 gap-3 text-base"
              onClick={handleFacebookConnect}
              disabled={isConnected('facebook')}
              data-testid="button-oauth-facebook"
            >
              <Facebook className="h-6 w-6" />
              {isConnected('facebook') ? (
                <span>Facebook Connected</span>
              ) : (
                <span>Connect with Facebook</span>
              )}
            </Button>
            
            <Button
              variant={isConnected('linkedin') ? "secondary" : "outline"}
              className="h-14 gap-3 text-base"
              onClick={handleLinkedInConnect}
              disabled={isConnected('linkedin')}
              data-testid="button-oauth-linkedin"
            >
              <Linkedin className="h-6 w-6" />
              {isConnected('linkedin') ? (
                <span>LinkedIn Connected</span>
              ) : (
                <span>Connect with LinkedIn</span>
              )}
            </Button>
          </div>

          <div className="mt-6 p-4 bg-muted/50 rounded-lg">
            <h3 className="font-medium text-sm mb-2 flex items-center gap-2">
              <ExternalLink className="h-4 w-4" />
              How it works
            </h3>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>Click the connect button for your platform</li>
              <li>You'll be redirected to Facebook/LinkedIn's secure login page</li>
              <li>Enter your username and password there</li>
              <li>Grant permission for basic profile access</li>
              <li>You'll be redirected back here automatically</li>
            </ol>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Connected Accounts</h2>

          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : connections && connections.length > 0 ? (
            <div className="space-y-3">
              {connections.map((connection) => (
                <div
                  key={connection.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                  data-testid={`connection-${connection.platform}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      {getPlatformIcon(connection.platform)}
                    </div>
                    <div>
                      <p className="font-medium capitalize" data-testid={`text-platform-${connection.id}`}>
                        {connection.platform}
                      </p>
                      {connection.username && (
                        <p className="text-sm text-muted-foreground" data-testid={`text-username-${connection.id}`}>
                          {connection.username}
                        </p>
                      )}
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(connection.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-${connection.id}`}
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Disconnect
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground" data-testid="text-no-connections">
                No accounts connected yet
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                Connect a social media account above to get started
              </p>
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
