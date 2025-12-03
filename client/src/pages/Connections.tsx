import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { AppHeader } from "@/components/AppHeader";
import { Loader2, Trash2, Facebook, Linkedin, Plus } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { SocialConnection } from "@shared/schema";

export default function Connections() {
  const { toast } = useToast();
  const [platform, setPlatform] = useState<string>("");
  const [username, setUsername] = useState("");
  const [accessToken, setAccessToken] = useState("");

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
        invalid_state: 'Security validation failed. This might be a CSRF attack attempt.',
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

  const createMutation = useMutation({
    mutationFn: async (data: { platform: string; username?: string; accessToken: string }) => {
      return await apiRequest("POST", "/api/social-connections", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/social-connections"] });
      toast({
        title: "Connection added",
        description: "Your social media account has been connected successfully.",
      });
      setPlatform("");
      setUsername("");
      setAccessToken("");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to connect account",
        description: error.message,
        variant: "destructive",
      });
    },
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

  const handleAddConnection = () => {
    if (!platform || !accessToken) {
      toast({
        title: "Missing information",
        description: "Please select a platform and enter your access token.",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate({
      platform,
      username: username || undefined,
      accessToken,
    });
  };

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

  return (
    <div className="min-h-screen bg-background">
      <AppHeader title="Connections" showBack showNav={false} />

      <main className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2" data-testid="heading-connections">
            Social Media Connections
          </h1>
          <p className="text-muted-foreground">
            Connect your social media accounts to allow the agent to analyze your profile data
          </p>
        </div>

      <Card className="p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Connect via OAuth (Recommended)</h2>
        <p className="text-sm text-muted-foreground mb-4">
          Click a button below to securely connect your account through official OAuth login
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            variant="outline"
            className="h-12 gap-2"
            onClick={() => window.location.href = '/auth/facebook'}
            data-testid="button-oauth-facebook"
          >
            <Facebook className="h-5 w-5" />
            Connect with Facebook
          </Button>
          
          <Button
            variant="outline"
            className="h-12 gap-2"
            onClick={() => window.location.href = '/auth/linkedin'}
            data-testid="button-oauth-linkedin"
          >
            <Linkedin className="h-5 w-5" />
            Connect with LinkedIn
          </Button>
        </div>
      </Card>

      <Card className="p-6 mb-6">
        <h2 className="text-xl font-semibold mb-4">Manual Connection (Advanced)</h2>
        <p className="text-sm text-muted-foreground mb-4">
          For developers: manually enter an access token if you have one
        </p>
        
        <div className="space-y-4">
          <div>
            <Label htmlFor="platform" data-testid="label-platform">
              Platform
            </Label>
            <Select value={platform} onValueChange={setPlatform}>
              <SelectTrigger id="platform" data-testid="select-platform">
                <SelectValue placeholder="Select platform" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="facebook">Facebook</SelectItem>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="username" data-testid="label-username">
              Username (Optional)
            </Label>
            <Input
              id="username"
              data-testid="input-username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Your username or profile name"
            />
          </div>

          <div>
            <Label htmlFor="accessToken" data-testid="label-token">
              Access Token
            </Label>
            <Input
              id="accessToken"
              data-testid="input-token"
              type="password"
              value={accessToken}
              onChange={(e) => setAccessToken(e.target.value)}
              placeholder="Paste your OAuth access token here"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {platform === "facebook" && (
                <>
                  Get your token from{" "}
                  <a
                    href="https://developers.facebook.com/tools/explorer"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Facebook Graph API Explorer
                  </a>
                </>
              )}
              {platform === "linkedin" && (
                <>
                  Get your token from{" "}
                  <a
                    href="https://www.linkedin.com/developers/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    LinkedIn Developer Portal
                  </a>
                </>
              )}
              {!platform && "Select a platform first to see instructions"}
            </p>
          </div>

          <Button
            onClick={handleAddConnection}
            disabled={createMutation.isPending}
            data-testid="button-add-connection"
            className="w-full"
          >
            {createMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding Connection...
              </>
            ) : (
              <>
                <Plus className="mr-2 h-4 w-4" />
                Add Connection
              </>
            )}
          </Button>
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
                  {getPlatformIcon(connection.platform)}
                  <div>
                    <p className="font-medium capitalize" data-testid={`text-platform-${connection.id}`}>
                      {connection.platform}
                    </p>
                    {connection.username && (
                      <p className="text-sm text-muted-foreground" data-testid={`text-username-${connection.id}`}>
                        @{connection.username}
                      </p>
                    )}
                  </div>
                </div>

                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => deleteMutation.mutate(connection.id)}
                  disabled={deleteMutation.isPending}
                  data-testid={`button-delete-${connection.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8" data-testid="text-no-connections">
            No accounts connected yet. Add your first connection above.
          </p>
        )}
      </Card>
      </main>
    </div>
  );
}
