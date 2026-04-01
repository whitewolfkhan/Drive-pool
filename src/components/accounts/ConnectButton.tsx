// 'use client';

// import { useState } from 'react';
// import { Button } from '@/components/ui/button';
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogHeader,
//   DialogTitle,
// } from '@/components/ui/dialog';
// import { Plus, ExternalLink } from 'lucide-react';

// interface ConnectButtonProps {
//   onConnect: () => void;
//   isLoading?: boolean;
//   variant?: 'default' | 'outline' | 'ghost';
//   size?: 'default' | 'sm' | 'lg' | 'icon';
//   showInstructions?: boolean;
// }

// export function ConnectButton({
//   onConnect,
//   isLoading = false,
//   variant = 'default',
//   size = 'default',
//   showInstructions = false,
// }: ConnectButtonProps) {
//   const [showDialog, setShowDialog] = useState(false);

//   const handleClick = () => {
//     if (showInstructions) {
//       setShowDialog(true);
//     } else {
//       onConnect();
//     }
//   };

//   return (
//     <>
//       <Button variant={variant} size={size} onClick={handleClick} disabled={isLoading}>
//         <Plus className={size === 'icon' ? 'h-4 w-4' : 'mr-2 h-4 w-4'} />
//         {size !== 'icon' && (isLoading ? 'Connecting...' : 'Add Account')}
//       </Button>

//       <Dialog open={showDialog} onOpenChange={setShowDialog}>
//         <DialogContent className="sm:max-w-md">
//           <DialogHeader>
//             <DialogTitle>Connect Google Account</DialogTitle>
//             <DialogDescription>
//               You will be redirected to Google to authorize Drive Pool to access your Google Drive files.
//             </DialogDescription>
//           </DialogHeader>
//           <div className="space-y-4">
//             <div className="rounded-lg bg-muted p-4 text-sm">
//               <p className="font-medium mb-2">What you need to know:</p>
//               <ul className="list-disc list-inside space-y-1 text-muted-foreground">
//                 <li>Your files stay private on your machine</li>
//                 <li>We only request access to manage files</li>
//                 <li>You can disconnect anytime</li>
//               </ul>
//             </div>
//             <Button className="w-full" onClick={onConnect}>
//               <ExternalLink className="mr-2 h-4 w-4" />
//               Connect with Google
//             </Button>
//           </div>
//         </DialogContent>
//       </Dialog>
//     </>
//   );
// }







'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Plus, ExternalLink, Shield, FileBox, Zap } from 'lucide-react';

interface ConnectButtonProps {
  onConnect: () => void;
  isLoading?: boolean;
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  showInstructions?: boolean;
}

export function ConnectButton({
  onConnect,
  isLoading = false,
  variant = 'default',
  size = 'default',
  showInstructions = false,
}: ConnectButtonProps) {
  const [showDialog, setShowDialog] = useState(false);

  const handleClick = () => {
    if (showInstructions) {
      setShowDialog(true);
    } else {
      onConnect();
    }
  };

  return (
    <>
      <Button
        variant={variant}
        size={size}
        onClick={handleClick}
        disabled={isLoading}
        className={variant === 'default' ? 'rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all' : 'rounded-xl'}
      >
        <Plus className={size === 'icon' ? 'h-4 w-4' : 'mr-2 h-4 w-4'} />
        {size !== 'icon' && (isLoading ? 'Connecting...' : 'Add Account')}
      </Button>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader className="text-center sm:text-center">
            <div className="relative mx-auto mb-4">
              <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full scale-150" />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl gradient-primary shadow-lg">
                <Plus className="h-7 w-7 text-white" />
              </div>
            </div>
            <DialogTitle className="text-xl">Connect Google Account</DialogTitle>
            <DialogDescription className="text-base">
              Authorize Drive Pool to access your Google Drive files
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-5 mt-4">
            <div className="rounded-xl bg-muted/50 p-4 space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 shrink-0">
                  <Shield className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-sm">Privacy First</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Your files stay private on your local machine
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-500/10 shrink-0">
                  <FileBox className="h-4 w-4 text-green-500" />
                </div>
                <div>
                  <p className="font-medium text-sm">File Access Only</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    We only request permissions to manage files
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 shrink-0">
                  <Zap className="h-4 w-4 text-purple-500" />
                </div>
                <div>
                  <p className="font-medium text-sm">Instant Disconnect</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Revoke access anytime from your Google account
                  </p>
                </div>
              </div>
            </div>
            
            <Button 
              className="w-full rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl transition-shadow" 
              onClick={onConnect}
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              Connect with Google
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}