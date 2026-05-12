import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation, useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Menu, Send, Plus, Trash2, Sparkles, MessageCircleHeart } from 'lucide-react';
import {
  useGetOpenaiConversation,
  useListOpenaiConversations,
  useCreateOpenaiConversation,
  useDeleteOpenaiConversation,
  getListOpenaiConversationsQueryKey,
  getGetOpenaiConversationQueryKey,
} from '@workspace/api-client-react';
import { useChatStream } from '@/hooks/use-chat-stream';
import { useQueryClient } from '@tanstack/react-query';
import { FloatingHearts, SparkleParticle } from '@/components/floating-hearts';
import { playClick, playSend, playDelete } from '@/lib/sound';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';

interface Sparkle {
  id: number;
  x: number;
  y: number;
}

const SUGGESTED_PROMPTS = [
  "Write me a love poem",
  "How do I express my feelings?",
  "Plan a romantic date night",
  "Send a sweet good morning message",
];

export function ChatPage() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const conversationId = params.id ? parseInt(params.id) : undefined;

  const { data: conversations } = useListOpenaiConversations();
  const { data: conversationData } = useGetOpenaiConversation(
    conversationId || 0,
    { query: { enabled: !!conversationId, queryKey: getGetOpenaiConversationQueryKey(conversationId || 0) } }
  );

  const createConversation = useCreateOpenaiConversation();
  const deleteConversation = useDeleteOpenaiConversation();
  const queryClient = useQueryClient();
  const { sendMessage, streamingMessage, isStreaming, optimisticMessage } = useChatStream(conversationId);

  const [input, setInput] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sparkleId = useRef(0);

  const addSparkle = useCallback((e: React.MouseEvent) => {
    const id = sparkleId.current++;
    setSparkles(prev => [...prev, { id, x: e.clientX, y: e.clientY }]);
    setTimeout(() => setSparkles(prev => prev.filter(s => s.id !== id)), 700);
  }, []);

  const handleNewChat = (e: React.MouseEvent) => {
    playClick();
    addSparkle(e);
    createConversation.mutate(
      { data: { title: 'New Chat' } },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
          setLocation(`/c/${data.id}`);
          setIsSidebarOpen(false);
        },
      }
    );
  };

  const handleDeleteChat = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    playDelete();
    addSparkle(e);
    deleteConversation.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
          if (conversationId === id) setLocation('/');
        },
      }
    );
  };

  const handleSend = (e?: React.MouseEvent) => {
    if (!input.trim() || isStreaming) return;
    if (e) addSparkle(e);
    playSend();

    if (!conversationId) {
      createConversation.mutate(
        { data: { title: input.substring(0, 30) } },
        {
          onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
            setLocation(`/c/${data.id}`);
          },
        }
      );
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
    <div
      className="flex h-full w-full flex-col glass-deep"
      style={{ borderRight: '1px solid rgba(255,45,142,0.15)' }}
    >
      {/* Logo */}
      <div className="p-5 border-b border-pink-500/10">
        <div className="flex items-center gap-2 mb-4">
          <div className="animate-heartbeat">
            <Heart className="h-5 w-5 fill-pink-400 text-pink-400" />
          </div>
          <span
            className="text-lg font-bold love-gradient-text"
            style={{ fontFamily: 'Pacifico, cursive' }}
          >
            LoveChat
          </span>
        </div>
        <motion.button
          data-testid="button-new-chat"
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl love-gradient text-white font-semibold text-sm shadow-lg transition-all"
          style={{ boxShadow: '0 0 20px rgba(255,45,142,0.4), 0 0 40px rgba(192,38,211,0.2)' }}
        >
          <Plus className="h-4 w-4" />
          New Chat
        </motion.button>
      </div>

      {/* Conversation List */}
      <ScrollArea className="flex-1 px-3 py-3">
        <div className="space-y-1.5">
          {!conversations?.length && (
            <div className="text-center px-4 py-10 text-sm text-muted-foreground">
              <Heart className="h-8 w-8 mx-auto mb-2 text-pink-400/30 fill-pink-400/20" />
              <p>No chats yet.</p>
              <p className="text-xs mt-1 opacity-60">Start a new conversation!</p>
            </div>
          )}
          {conversations?.map((conv) => (
            <motion.div
              key={conv.id}
              data-testid={`card-conversation-${conv.id}`}
              whileHover={{ x: 3 }}
              onClick={() => {
                playClick();
                setLocation(`/c/${conv.id}`);
                setIsSidebarOpen(false);
              }}
              className={cn(
                'group flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-sm cursor-pointer transition-all duration-200',
                conversationId === conv.id
                  ? 'glass-pink neon-border text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-pink-500/5 border border-transparent'
              )}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <MessageCircleHeart
                  className={cn(
                    'h-3.5 w-3.5 shrink-0',
                    conversationId === conv.id ? 'text-pink-400' : 'opacity-50'
                  )}
                />
                <span className="truncate font-medium">{conv.title || 'New Chat'}</span>
              </div>
              <motion.button
                whileHover={{ scale: 1.2 }}
                whileTap={{ scale: 0.85 }}
                data-testid={`button-delete-${conv.id}`}
                className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-lg hover:bg-rose-500/20 hover:text-rose-400"
                onClick={(e) => handleDeleteChat(conv.id, e)}
              >
                <Trash2 className="h-3 w-3" />
              </motion.button>
            </motion.div>
          ))}
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-pink-500/10 text-center text-xs text-muted-foreground/40">
        Made with <Heart className="inline h-3 w-3 fill-pink-400/60 text-pink-400/60 mx-0.5" /> for you
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background relative">
      {/* Animated background */}
      <FloatingHearts />

      {/* Sparkle particles */}
      {sparkles.map(s => <SparkleParticle key={s.id} x={s.x} y={s.y} />)}

      {/* Radial ambient glows */}
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background: `
            radial-gradient(ellipse 60% 50% at 20% 80%, rgba(255,45,142,0.07) 0%, transparent 70%),
            radial-gradient(ellipse 50% 40% at 80% 20%, rgba(124,58,237,0.08) 0%, transparent 70%),
            radial-gradient(ellipse 40% 60% at 50% 50%, rgba(192,38,211,0.04) 0%, transparent 70%)
          `,
        }}
      />

      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-72 flex-col relative z-10">
        <SidebarContent />
      </div>

      {/* Main area */}
      <div className="flex flex-1 flex-col relative z-10 min-w-0">
        {/* Header */}
        <header
          className="flex h-14 items-center gap-3 px-4 sticky top-0 z-20 glass-deep"
          style={{ borderBottom: '1px solid rgba(255,45,142,0.12)' }}
        >
          {/* Mobile menu */}
          <Drawer open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
            <DrawerTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden text-pink-300 hover:text-pink-200 hover:bg-pink-500/10"
                data-testid="button-menu"
                onClick={() => playClick()}
              >
                <Menu className="h-5 w-5" />
              </Button>
            </DrawerTrigger>
            <DrawerContent className="h-[85vh] bg-background border-pink-500/20">
              <SidebarContent />
            </DrawerContent>
          </Drawer>

          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Heart className="h-4 w-4 fill-pink-400 text-pink-400 animate-heartbeat shrink-0" />
            <span className="text-sm font-semibold truncate text-foreground/80">
              {conversationData?.title || 'LoveChat AI'}
            </span>
          </div>

          <motion.div
            animate={{ rotate: [0, 15, -10, 15, 0] }}
            transition={{ duration: 3, repeat: Infinity, repeatDelay: 4 }}
          >
            <Sparkles className="h-4 w-4 text-purple-400 opacity-70" />
          </motion.div>
        </header>

        {/* Messages area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 relative">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">

            {/* Welcome screen */}
            {!conversationId && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="flex flex-col items-center justify-center py-16 text-center space-y-8"
              >
                {/* Glowing heart icon */}
                <div className="relative">
                  <div
                    className="absolute -inset-10 rounded-full opacity-40"
                    style={{
                      background: 'radial-gradient(circle, rgba(255,45,142,0.35) 0%, rgba(124,58,237,0.2) 50%, transparent 70%)',
                      animation: 'glow-pulse 2.5s ease-in-out infinite',
                    }}
                  />
                  <motion.div
                    className="h-24 w-24 rounded-full flex items-center justify-center relative z-10 glass-pink neon-border"
                    animate={{ scale: [1, 1.04, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  >
                    <Heart className="h-10 w-10 fill-pink-400 text-pink-400 animate-heartbeat" />
                  </motion.div>
                </div>

                <div className="space-y-3">
                  <h1
                    className="text-5xl love-gradient-text"
                    style={{ fontFamily: 'Pacifico, cursive' }}
                  >
                    LoveChat
                  </h1>
                  <p className="text-muted-foreground text-sm max-w-xs mx-auto leading-relaxed">
                    Your romantic AI companion — here to help you express what's in your heart.
                  </p>
                </div>

                {/* Suggested prompts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                  {SUGGESTED_PROMPTS.map((prompt, i) => (
                    <motion.button
                      key={i}
                      data-testid={`button-prompt-${i}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + i * 0.08 }}
                      whileHover={{ scale: 1.03, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={(e) => {
                        playClick();
                        addSparkle(e);
                        setInput(prompt);
                        textareaRef.current?.focus();
                      }}
                      className="text-left px-4 py-3 rounded-2xl glass-pink neon-border text-sm text-foreground/80 hover:text-foreground transition-all duration-300 font-medium"
                    >
                      <span className="text-pink-400 mr-1.5">♡</span>
                      {prompt}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Message bubbles */}
            <AnimatePresence initial={false}>
              {conversationData?.messages.map((msg, idx) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.3), ease: [0.34, 1.2, 0.64, 1] }}
                  className={cn('flex w-full', msg.role === 'user' ? 'justify-end' : 'justify-start')}
                >
                  {msg.role === 'assistant' && (
                    <div className="mr-2 mt-1 shrink-0">
                      <div className="h-7 w-7 rounded-full glass-pink neon-border flex items-center justify-center">
                        <Heart className="h-3 w-3 fill-pink-400 text-pink-400" />
                      </div>
                    </div>
                  )}
                  <div
                    data-testid={`text-message-${msg.id}`}
                    className={cn(
                      'max-w-[80%] rounded-3xl px-5 py-3.5 text-[14.5px] leading-relaxed font-medium',
                      msg.role === 'user'
                        ? 'text-white rounded-br-lg'
                        : 'glass-pink neon-border text-foreground rounded-bl-lg'
                    )}
                    style={
                      msg.role === 'user'
                        ? {
                            background: 'linear-gradient(135deg, #ff2d8e, #c026d3, #7c3aed)',
                            boxShadow: '0 4px 24px rgba(255,45,142,0.4), 0 0 40px rgba(192,38,211,0.2)',
                          }
                        : {}
                    }
                  >
                    {msg.content}
                  </div>
                </motion.div>
              ))}

              {/* Optimistic user message */}
              {optimisticMessage && (
                <motion.div
                  key="optimistic"
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="flex w-full justify-end"
                >
                  <div
                    className="max-w-[80%] rounded-3xl rounded-br-lg px-5 py-3.5 text-[14.5px] leading-relaxed font-medium text-white"
                    style={{
                      background: 'linear-gradient(135deg, #ff2d8e, #c026d3, #7c3aed)',
                      boxShadow: '0 4px 24px rgba(255,45,142,0.4)',
                    }}
                  >
                    {optimisticMessage}
                  </div>
                </motion.div>
              )}

              {/* Streaming assistant message */}
              {(isStreaming || streamingMessage) && (
                <motion.div
                  key="streaming"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex w-full justify-start"
                >
                  <div className="mr-2 mt-1 shrink-0">
                    <motion.div
                      className="h-7 w-7 rounded-full glass-pink neon-border flex items-center justify-center"
                      animate={{ boxShadow: ['0 0 8px rgba(255,45,142,0.4)', '0 0 20px rgba(255,45,142,0.7)', '0 0 8px rgba(255,45,142,0.4)'] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                    >
                      <Heart className="h-3 w-3 fill-pink-400 text-pink-400 animate-heartbeat" />
                    </motion.div>
                  </div>
                  <div className="max-w-[80%] rounded-3xl rounded-bl-lg px-5 py-3.5 text-[14.5px] leading-relaxed font-medium glass-pink neon-border text-foreground">
                    {streamingMessage ? (
                      <span>
                        {streamingMessage}
                        <motion.span
                          className="inline-block w-1.5 h-4 ml-1 rounded-full bg-pink-400 align-middle"
                          animate={{ opacity: [1, 0, 1] }}
                          transition={{ duration: 0.7, repeat: Infinity }}
                        />
                      </span>
                    ) : (
                      <div className="flex gap-1.5 py-1 items-center">
                        {[0, 0.18, 0.36].map((delay, i) => (
                          <motion.div
                            key={i}
                            className="w-2 h-2 rounded-full"
                            style={{ background: 'linear-gradient(135deg, #ff2d8e, #c026d3)' }}
                            animate={{ y: [0, -5, 0], scale: [1, 1.2, 1] }}
                            transition={{ duration: 0.7, repeat: Infinity, delay }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Input area */}
        <div className="p-4 pt-0">
          <div className="mx-auto max-w-2xl">
            <div
              className="relative rounded-3xl glass-deep transition-all duration-300 group"
              style={{ border: '1px solid rgba(255,45,142,0.2)' }}
              onFocus={() => {}}
            >
              {/* Subtle glow behind input */}
              <div
                className="absolute -inset-px rounded-3xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{
                  background: 'linear-gradient(135deg, rgba(255,45,142,0.15), rgba(192,38,211,0.1), rgba(124,58,237,0.12))',
                  filter: 'blur(8px)',
                }}
              />

              <div className="relative flex items-end gap-2 p-2">
                <Textarea
                  ref={textareaRef}
                  data-testid="input-message"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Say something romantic..."
                  className="min-h-[46px] max-h-52 resize-none border-0 bg-transparent px-4 py-3.5 focus-visible:ring-0 shadow-none text-[14.5px] font-medium placeholder:text-muted-foreground/50"
                  rows={1}
                />

                <div className="pb-2 pr-1 shrink-0">
                  <motion.button
                    data-testid="button-send"
                    onClick={(e) => handleSend(e)}
                    disabled={!input.trim() || isStreaming}
                    whileTap={input.trim() ? { scale: 0.88, rotate: -12 } : {}}
                    className={cn(
                      'h-11 w-11 rounded-2xl flex items-center justify-center transition-all duration-300',
                      input.trim() && !isStreaming
                        ? 'love-gradient text-white send-btn-glow'
                        : 'bg-white/5 text-white/20 cursor-not-allowed'
                    )}
                  >
                    {isStreaming ? (
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      >
                        <Heart className="h-5 w-5 fill-current" />
                      </motion.div>
                    ) : (
                      <Send className="h-5 w-5" />
                    )}
                  </motion.button>
                </div>
              </div>
            </div>

            <p className="text-center mt-2 text-[11px] text-muted-foreground/35 font-medium">
              LoveChat may sometimes get things wrong ♡
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
