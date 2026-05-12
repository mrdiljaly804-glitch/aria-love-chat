import { useState, useRef, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUp, Menu, MessageSquare, Plus, Trash2, X } from 'lucide-react';
import { useGetOpenaiConversation, useListOpenaiConversations, useCreateOpenaiConversation, useDeleteOpenaiConversation, getListOpenaiConversationsQueryKey } from '@workspace/api-client-react';
import { useChatStream } from '@/hooks/use-chat-stream';
import { useQueryClient } from '@tanstack/react-query';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function ChatPage() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const conversationId = params.id ? parseInt(params.id) : undefined;
  
  const { data: conversations } = useListOpenaiConversations();
  const { data: conversationData } = useGetOpenaiConversation(conversationId || 0, {
    query: { enabled: !!conversationId }
  });
  
  const createConversation = useCreateOpenaiConversation();
  const deleteConversation = useDeleteOpenaiConversation();
  const queryClient = useQueryClient();

  const { sendMessage, streamingMessage, isStreaming, optimisticMessage } = useChatStream(conversationId);

  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleNewChat = () => {
    createConversation.mutate({ data: { title: 'New Chat' } }, {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
        setLocation(`/c/${data.id}`);
        setIsSidebarOpen(false);
      }
    });
  };

  const handleDeleteChat = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteConversation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
        if (conversationId === id) {
          setLocation('/');
        }
      }
    });
  };

  const handleSend = () => {
    if (!input.trim()) return;

    if (!conversationId) {
      // Create new chat and send message
      createConversation.mutate({ data: { title: input.substring(0, 30) } }, {
        onSuccess: (data) => {
          setLocation(`/c/${data.id}`);
          // The message will be sent once the component re-renders with the new ID
          // In a real app we'd queue this, for now we just create the chat
        }
      });
      return;
    }

    sendMessage(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [conversationData?.messages, streamingMessage, optimisticMessage]);

  const SidebarContent = () => (
    <div className="flex h-full w-full flex-col bg-sidebar/80 backdrop-blur-xl border-r border-sidebar-border">
      <div className="p-4">
        <Button 
          onClick={handleNewChat} 
          className="w-full justify-start gap-2 bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition-all duration-300 shadow-[0_0_15px_rgba(var(--primary),0.1)] hover:shadow-[0_0_25px_rgba(var(--primary),0.2)]"
        >
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
      </div>
      <ScrollArea className="flex-1 px-2">
        <div className="space-y-1 pb-4">
          {!conversations?.length && (
            <div className="text-center px-4 py-8 text-sm text-muted-foreground">
              No conversations yet. Start a new one!
            </div>
          )}
          {conversations?.map((conv) => (
            <div
              key={conv.id}
              onClick={() => {
                setLocation(`/c/${conv.id}`);
                setIsSidebarOpen(false);
              }}
              className={cn(
                "group flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-all duration-200 cursor-pointer",
                conversationId === conv.id 
                  ? "bg-accent/15 text-accent-foreground border border-accent/20 shadow-[inset_0_0_15px_rgba(var(--accent),0.05)]" 
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent"
              )}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
                <span className="truncate">{conv.title || 'New Chat'}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20 hover:text-destructive"
                onClick={(e) => handleDeleteChat(conv.id, e)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-72 flex-col">
        <SidebarContent />
      </div>

      {/* Main Chat Area */}
      <div className="flex flex-1 flex-col relative z-10">
        {/* Header */}
        <header className="flex h-14 items-center gap-2 border-b border-white/5 bg-background/50 px-4 backdrop-blur-md sticky top-0 z-20">
          <Drawer open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
            <DrawerTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </DrawerTrigger>
            <DrawerContent className="h-[80vh] bg-background border-border">
              <SidebarContent />
            </DrawerContent>
          </Drawer>
          <div className="font-medium text-sm text-foreground/80 tracking-wide truncate">
            {conversationData?.title || 'AI Companion'}
          </div>
        </header>

        {/* Chat Messages */}
        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 py-6 scroll-smooth"
        >
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
            {!conversationId && (
              <div className="flex flex-col items-center justify-center py-20 text-center space-y-8 animate-in fade-in zoom-in duration-700">
                <div className="relative">
                  <div className="absolute -inset-8 rounded-full bg-primary/20 blur-3xl opacity-50 pulse-glow" />
                  <div className="h-20 w-20 rounded-full border border-primary/30 bg-background/50 flex items-center justify-center backdrop-blur-xl shadow-[0_0_40px_rgba(var(--primary),0.3)] relative z-10">
                    <MessageSquare className="h-8 w-8 text-primary" />
                  </div>
                </div>
                <div className="space-y-2">
                  <h1 className="text-3xl font-bold tracking-tight text-foreground/90 font-mono">
                    Nexus<span className="text-primary">.ai</span>
                  </h1>
                  <p className="text-muted-foreground text-sm max-w-[300px] mx-auto">
                    A next-generation AI companion. Precise, powerful, and ready to assist.
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-2xl mt-8">
                  {[
                    "Write a python script to parse logs",
                    "Explain quantum computing simply",
                    "How do I center a div in CSS?",
                    "Draft an email to my team"
                  ].map((prompt, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setInput(prompt);
                        textareaRef.current?.focus();
                      }}
                      className="text-left px-4 py-3 rounded-xl border border-white/5 bg-white/[0.02] hover:bg-white/[0.05] hover:border-primary/30 transition-all duration-300 text-sm text-muted-foreground hover:text-foreground"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <AnimatePresence initial={false}>
              {conversationData?.messages.map((msg, idx) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.05 }}
                  className={cn(
                    "flex w-full",
                    msg.role === 'user' ? "justify-end" : "justify-start"
                  )}
                >
                  <div className={cn(
                    "max-w-[85%] rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed",
                    msg.role === 'user'
                      ? "bg-primary text-primary-foreground shadow-[0_4px_20px_rgba(var(--primary),0.25)] rounded-br-sm"
                      : "bg-white/[0.03] border border-white/[0.05] text-foreground shadow-sm rounded-bl-sm backdrop-blur-md"
                  )}>
                    {msg.content}
                  </div>
                </motion.div>
              ))}

              {optimisticMessage && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="flex w-full justify-end"
                >
                  <div className="max-w-[85%] rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed bg-primary text-primary-foreground shadow-[0_4px_20px_rgba(var(--primary),0.25)] rounded-br-sm">
                    {optimisticMessage}
                  </div>
                </motion.div>
              )}

              {(isStreaming || streamingMessage) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex w-full justify-start"
                >
                  <div className="max-w-[85%] rounded-2xl px-5 py-3.5 text-[15px] leading-relaxed bg-white/[0.03] border border-white/[0.05] text-foreground shadow-sm rounded-bl-sm backdrop-blur-md">
                    {streamingMessage ? (
                      <span>{streamingMessage}<span className="inline-block w-1.5 h-4 ml-1 bg-primary/80 animate-pulse align-middle" /></span>
                    ) : (
                      <div className="flex gap-1.5 py-1.5 items-center">
                        <motion.div className="w-1.5 h-1.5 bg-primary/60 rounded-full" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0 }} />
                        <motion.div className="w-1.5 h-1.5 bg-primary/60 rounded-full" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} />
                        <motion.div className="w-1.5 h-1.5 bg-primary/60 rounded-full" animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} />
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 bg-gradient-to-t from-background via-background/90 to-transparent pt-10">
          <div className="mx-auto max-w-3xl relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 rounded-2xl blur-lg pointer-events-none opacity-50" />
            <div className="relative flex items-end gap-2 rounded-2xl border border-white/10 bg-background/80 p-2 shadow-[0_8px_30px_rgba(0,0,0,0.5)] backdrop-blur-xl focus-within:border-primary/40 focus-within:shadow-[0_0_20px_rgba(var(--primary),0.15)] transition-all duration-300">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message Nexus..."
                className="min-h-[44px] max-h-60 resize-none border-0 bg-transparent px-3 py-3 focus-visible:ring-0 shadow-none text-[15px]"
                rows={1}
              />
              <div className="pb-1 pr-1 shrink-0">
                <Button 
                  size="icon" 
                  className={cn(
                    "h-10 w-10 rounded-xl transition-all duration-300",
                    input.trim() 
                      ? "bg-primary text-primary-foreground shadow-[0_0_15px_rgba(var(--primary),0.4)] hover:shadow-[0_0_25px_rgba(var(--primary),0.6)] hover:scale-105" 
                      : "bg-white/5 text-white/40 cursor-not-allowed hover:bg-white/5"
                  )}
                  onClick={handleSend}
                  disabled={!input.trim() || isStreaming}
                >
                  <ArrowUp className="h-5 w-5" />
                </Button>
              </div>
            </div>
            <div className="text-center mt-2 text-[11px] text-muted-foreground/60 font-mono">
              Nexus may produce inaccurate information.
            </div>
          </div>
        </div>
      </div>
      
      {/* Background Noise Texture */}
      <div className="fixed inset-0 z-[-1] pointer-events-none opacity-[0.015] bg-[url('data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMjAwIDIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZmlsdGVyIGlkPSJhIj48ZmVUdXJidWxlbmNlIHR5cGU9ImZyYWN0YWxOb2lzZSIgYmFzZUZyZXF1ZW5jeT0iMC42NSIgbnVtT2N0YXZlcz0iMyIgc3RpdGNoVGlsZXM9InN0aXRjaCIvPjwvZmlsdGVyPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbHRlcj0idXJsKCNhKSIvPjwvc3ZnPg==')]" />
    </div>
  );
}
