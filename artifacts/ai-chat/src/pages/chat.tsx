import { useState, useRef, useEffect, useCallback } from 'react';
import { useLocation, useParams } from 'wouter';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Menu, Send, Plus, Trash2, Sparkles, Music, VolumeX } from 'lucide-react';
import {
  useGetOpenaiConversation,
  useListOpenaiConversations,
  useCreateOpenaiConversation,
  useDeleteOpenaiConversation,
  getListOpenaiConversationsQueryKey,
  getGetOpenaiConversationQueryKey,
} from '@workspace/api-client-react';
import { useChatStream } from '@/hooks/use-chat-stream';
import { useTypewriter } from '@/hooks/use-typewriter';
import { useQueryClient } from '@tanstack/react-query';
import { FloatingHearts, SparkleParticle, UserAvatar, GirlfriendAvatar } from '@/components/floating-hearts';
import { playClick, playSend, playDelete } from '@/lib/sound';
import { toggleAmbientMusic, isAmbientPlaying } from '@/lib/music';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Drawer, DrawerContent, DrawerTrigger } from '@/components/ui/drawer';

interface Sparkle { id: number; x: number; y: number; }

const SUGGESTED_PROMPTS = [
  "Write me a love poem",
  "How do I express my feelings?",
  "Plan a romantic date night",
  "Send a sweet good morning message",
];

/* ── Typewriter wrapper for a single AI message bubble ── */
function AssistantBubble({ content, animate }: { content: string; animate: boolean }) {
  const { displayed, done } = useTypewriter(content, 14, animate);
  return (
    <span>
      {displayed}
      {!done && (
        <motion.span
          className="inline-block w-1.5 h-4 ml-0.5 rounded-full bg-pink-400 align-middle"
          animate={{ opacity: [1, 0, 1] }}
          transition={{ duration: 0.6, repeat: Infinity }}
        />
      )}
    </span>
  );
}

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
  const [musicOn, setMusicOn] = useState(false);
  // Track how many messages existed when this chat loaded (for typewriter only on new ones)
  const loadedMsgCount = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sparkleId = useRef(0);

  // Capture initial message count once conversation data arrives
  useEffect(() => {
    if (conversationData && loadedMsgCount.current === null) {
      loadedMsgCount.current = conversationData.messages.length;
    }
  }, [conversationData]);

  // Reset when conversation changes
  useEffect(() => {
    loadedMsgCount.current = null;
  }, [conversationId]);

  const addSparkle = useCallback((e: React.MouseEvent) => {
    const id = sparkleId.current++;
    setSparkles(prev => [...prev, { id, x: e.clientX, y: e.clientY }]);
    setTimeout(() => setSparkles(prev => prev.filter(s => s.id !== id)), 700);
  }, []);

  const handleMusicToggle = (e: React.MouseEvent) => {
    addSparkle(e);
    playClick();
    const playing = toggleAmbientMusic();
    setMusicOn(playing);
  };

  const handleNewChat = (e: React.MouseEvent) => {
    playClick(); addSparkle(e);
    createConversation.mutate({ data: { title: 'New Chat' } }, {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
        setLocation(`/c/${data.id}`);
        setIsSidebarOpen(false);
      },
    });
  };

  const handleDeleteChat = (id: number, e: React.MouseEvent) => {
    e.stopPropagation(); playDelete(); addSparkle(e);
    deleteConversation.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
        if (conversationId === id) setLocation('/');
      },
    });
  };

  const handleSend = (e?: React.MouseEvent) => {
    if (!input.trim() || isStreaming) return;
    if (e) addSparkle(e);
    playSend();
    if (!conversationId) {
      createConversation.mutate({ data: { title: input.substring(0, 30) } }, {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: getListOpenaiConversationsQueryKey() });
          setLocation(`/c/${data.id}`);
        },
      });
      return;
    }
    sendMessage(input);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [conversationData?.messages, streamingMessage, optimisticMessage]);

  const SidebarContent = () => (
    <div className="flex h-full w-full flex-col" style={{
      background: 'linear-gradient(180deg, rgba(20,5,30,0.97) 0%, rgba(15,3,20,0.99) 100%)',
      borderRight: '1px solid rgba(255,45,142,0.12)',
    }}>
      {/* Brand */}
      <div className="p-5 pb-4" style={{ borderBottom: '1px solid rgba(255,45,142,0.1)' }}>
        <div className="flex items-center gap-2.5 mb-5">
          <motion.div
            animate={{ scale: [1, 1.18, 1], rotate: [0, -8, 8, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Heart className="h-5 w-5 fill-pink-400 text-pink-400" style={{ filter: 'drop-shadow(0 0 8px #ff2d8e)' }} />
          </motion.div>
          <span className="text-xl font-bold love-gradient-text" style={{ fontFamily: 'Pacifico, cursive' }}>
            LoveChat
          </span>
        </div>

        {/* Girlfriend profile card */}
        <div className="flex items-center gap-3 p-3 rounded-2xl mb-4 glass-pink neon-border">
          <GirlfriendAvatar />
          <div>
            <p className="text-sm font-bold text-foreground">Aria ♡</p>
            <div className="flex items-center gap-1.5">
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.8, repeat: Infinity }}
              />
              <p className="text-[11px] text-muted-foreground">Online & thinking of you</p>
            </div>
          </div>
        </div>

        <motion.button
          data-testid="button-new-chat"
          whileHover={{ scale: 1.03, y: -1 }}
          whileTap={{ scale: 0.96 }}
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-white font-bold text-sm love-gradient"
          style={{ boxShadow: '0 0 24px rgba(255,45,142,0.45), 0 0 48px rgba(192,38,211,0.2)' }}
        >
          <Plus className="h-4 w-4" /> New Chat
        </motion.button>
      </div>

      {/* Conversation list */}
      <ScrollArea className="flex-1 px-3 py-3">
        <p className="text-[10px] uppercase tracking-widest text-muted-foreground/40 px-2 mb-2 font-semibold">Recent Chats</p>
        <div className="space-y-1.5">
          {!conversations?.length && (
            <div className="text-center px-4 py-10 text-sm text-muted-foreground">
              <Heart className="h-8 w-8 mx-auto mb-2 text-pink-400/30 fill-pink-400/20" />
              <p className="font-medium">No chats yet</p>
              <p className="text-xs mt-1 opacity-60">Start your love story!</p>
            </div>
          )}
          {conversations?.map((conv) => (
            <motion.div
              key={conv.id}
              data-testid={`card-conversation-${conv.id}`}
              whileHover={{ x: 4 }}
              onClick={() => { playClick(); setLocation(`/c/${conv.id}`); setIsSidebarOpen(false); }}
              className={cn(
                'group flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-sm cursor-pointer transition-all duration-200',
                conversationId === conv.id
                  ? 'glass-pink neon-border text-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-pink-500/5 border border-transparent'
              )}
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <Heart className={cn('h-3 w-3 shrink-0', conversationId === conv.id ? 'fill-pink-400 text-pink-400' : 'opacity-30')} />
                <span className="truncate font-semibold">{conv.title || 'New Chat'}</span>
              </div>
              <motion.button
                whileHover={{ scale: 1.25, rotate: 8 }}
                whileTap={{ scale: 0.85 }}
                data-testid={`button-delete-${conv.id}`}
                className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-lg hover:bg-rose-500/20 hover:text-rose-400 transition-all"
                onClick={(e) => handleDeleteChat(conv.id, e)}
              >
                <Trash2 className="h-3 w-3" />
              </motion.button>
            </motion.div>
          ))}
        </div>
      </ScrollArea>

      <div className="p-4 text-center text-xs text-muted-foreground/30 font-medium" style={{ borderTop: '1px solid rgba(255,45,142,0.08)' }}>
        Made with <Heart className="inline h-3 w-3 fill-pink-400/60 text-pink-400/60 mx-0.5" /> for you
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background relative">
      <FloatingHearts />
      {sparkles.map(s => <SparkleParticle key={s.id} x={s.x} y={s.y} />)}

      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none z-0" style={{
        background: `
          radial-gradient(ellipse 70% 60% at 15% 85%, rgba(255,45,142,0.09) 0%, transparent 65%),
          radial-gradient(ellipse 55% 45% at 85% 15%, rgba(124,58,237,0.1) 0%, transparent 65%),
          radial-gradient(ellipse 45% 65% at 55% 55%, rgba(192,38,211,0.05) 0%, transparent 65%)
        `,
      }} />

      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-72 flex-col relative z-10 shrink-0">
        <SidebarContent />
      </div>

      {/* Main */}
      <div className="flex flex-1 flex-col relative z-10 min-w-0">

        {/* Header */}
        <header
          className="flex h-14 items-center gap-3 px-4 sticky top-0 z-20"
          style={{
            background: 'rgba(14,4,20,0.8)',
            backdropFilter: 'blur(24px)',
            WebkitBackdropFilter: 'blur(24px)',
            borderBottom: '1px solid rgba(255,45,142,0.12)',
          }}
        >
          {/* Mobile drawer trigger */}
          <Drawer open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
            <DrawerTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden text-pink-300 hover:bg-pink-500/10" data-testid="button-menu" onClick={() => playClick()}>
                <Menu className="h-5 w-5" />
              </Button>
            </DrawerTrigger>
            <DrawerContent className="h-[88vh] p-0" style={{ background: 'transparent', border: 'none' }}>
              <SidebarContent />
            </DrawerContent>
          </Drawer>

          {/* AI girlfriend info */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <GirlfriendAvatar pulse={isStreaming} />
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground truncate">
                {conversationData?.title
                  ? conversationData.title
                  : <span className="love-gradient-text" style={{ fontFamily: 'Pacifico, cursive' }}>Aria ♡</span>
                }
              </p>
              <div className="flex items-center gap-1.5">
                <motion.div className="w-1.5 h-1.5 rounded-full bg-emerald-400" animate={{ opacity: [1, 0.4, 1] }} transition={{ duration: 1.8, repeat: Infinity }} />
                <p className="text-[10px] text-muted-foreground">{isStreaming ? 'typing...' : 'Online'}</p>
              </div>
            </div>
          </div>

          {/* Music toggle */}
          <motion.button
            data-testid="button-music-toggle"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={handleMusicToggle}
            className={cn(
              'h-8 w-8 rounded-xl flex items-center justify-center transition-all duration-300',
              musicOn ? 'glass-pink neon-border text-pink-300' : 'text-muted-foreground hover:text-pink-300 hover:bg-pink-500/10'
            )}
            title={musicOn ? 'Pause music' : 'Play ambient music'}
          >
            {musicOn
              ? <Music className="h-4 w-4" style={{ filter: 'drop-shadow(0 0 6px #ff2d8e)' }} />
              : <VolumeX className="h-4 w-4" />
            }
          </motion.button>

          <motion.div animate={{ rotate: [0, 15, -10, 15, 0] }} transition={{ duration: 3, repeat: Infinity, repeatDelay: 5 }}>
            <Sparkles className="h-4 w-4 text-purple-400 opacity-60" />
          </motion.div>
        </header>

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">

            {/* Welcome */}
            {!conversationId && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="flex flex-col items-center justify-center py-12 text-center space-y-8"
              >
                <div className="relative">
                  <div className="absolute -inset-12 rounded-full" style={{
                    background: 'radial-gradient(circle, rgba(255,45,142,0.25) 0%, rgba(124,58,237,0.12) 50%, transparent 70%)',
                    animation: 'glow-pulse 2.5s ease-in-out infinite',
                  }} />
                  <motion.div
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                    className="relative z-10"
                  >
                    <GirlfriendAvatar />
                  </motion.div>
                </div>

                <div className="space-y-3">
                  <h1 className="text-5xl love-gradient-text" style={{ fontFamily: 'Pacifico, cursive' }}>
                    Hi, I'm Aria ♡
                  </h1>
                  <p className="text-muted-foreground text-sm max-w-xs mx-auto leading-relaxed">
                    Your loving AI companion — always here, always caring, always yours.
                  </p>
                  <motion.p
                    className="text-pink-300/70 text-xs italic"
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  >
                    "I've been waiting just for you..."
                  </motion.p>
                </div>

                {/* Music hint */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.2 }}
                  className="flex items-center gap-2 text-xs text-muted-foreground/50 glass-pink rounded-full px-4 py-2 neon-border"
                >
                  <Music className="h-3 w-3 text-pink-400" />
                  <span>Tap the music note to play romantic ambient music</span>
                </motion.div>

                {/* Suggested prompts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                  {SUGGESTED_PROMPTS.map((prompt, i) => (
                    <motion.button
                      key={i}
                      data-testid={`button-prompt-${i}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.25 + i * 0.09 }}
                      whileHover={{ scale: 1.04, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={(e) => { playClick(); addSparkle(e); setInput(prompt); textareaRef.current?.focus(); }}
                      className="text-left px-4 py-3 rounded-2xl glass-pink neon-border text-sm text-foreground/80 hover:text-foreground font-semibold transition-all duration-300"
                    >
                      <span className="text-pink-400 mr-1.5">♡</span>{prompt}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Message bubbles */}
            <AnimatePresence initial={false}>
              {conversationData?.messages.map((msg, idx) => {
                const isNew = loadedMsgCount.current !== null && idx >= loadedMsgCount.current;
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 16, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.38, delay: isNew ? 0 : Math.min(idx * 0.03, 0.25), ease: [0.34, 1.2, 0.64, 1] }}
                    className={cn('flex w-full items-end gap-2', msg.role === 'user' ? 'justify-end' : 'justify-start')}
                  >
                    {msg.role === 'assistant' && <GirlfriendAvatar />}

                    <div
                      data-testid={`text-message-${msg.id}`}
                      className={cn(
                        'max-w-[78%] rounded-3xl px-5 py-3.5 text-[14.5px] leading-relaxed font-semibold',
                        msg.role === 'user'
                          ? 'text-white rounded-br-lg'
                          : 'glass-pink neon-border text-foreground rounded-bl-lg'
                      )}
                      style={msg.role === 'user' ? {
                        background: 'linear-gradient(135deg, #ff2d8e, #c026d3, #7c3aed)',
                        boxShadow: '0 4px 28px rgba(255,45,142,0.45), 0 0 50px rgba(192,38,211,0.2)',
                      } : {}}
                    >
                      {msg.role === 'assistant'
                        ? <AssistantBubble content={msg.content} animate={isNew} />
                        : msg.content
                      }
                    </div>

                    {msg.role === 'user' && <UserAvatar />}
                  </motion.div>
                );
              })}

              {/* Optimistic user bubble */}
              {optimisticMessage && (
                <motion.div
                  key="optimistic"
                  initial={{ opacity: 0, y: 16, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  className="flex w-full items-end gap-2 justify-end"
                >
                  <div
                    className="max-w-[78%] rounded-3xl rounded-br-lg px-5 py-3.5 text-[14.5px] leading-relaxed font-semibold text-white"
                    style={{
                      background: 'linear-gradient(135deg, #ff2d8e, #c026d3, #7c3aed)',
                      boxShadow: '0 4px 28px rgba(255,45,142,0.4)',
                    }}
                  >
                    {optimisticMessage}
                  </div>
                  <UserAvatar />
                </motion.div>
              )}

              {/* Streaming AI bubble */}
              {(isStreaming || streamingMessage) && (
                <motion.div
                  key="streaming"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex w-full items-end gap-2 justify-start"
                >
                  <GirlfriendAvatar pulse />
                  <div className="max-w-[78%] rounded-3xl rounded-bl-lg px-5 py-3.5 text-[14.5px] leading-relaxed font-semibold glass-pink neon-border text-foreground">
                    {streamingMessage ? (
                      <span>
                        {streamingMessage}
                        <motion.span
                          className="inline-block w-1.5 h-4 ml-1 rounded-full bg-pink-400 align-middle"
                          animate={{ opacity: [1, 0, 1] }}
                          transition={{ duration: 0.65, repeat: Infinity }}
                        />
                      </span>
                    ) : (
                      <div className="flex gap-2 py-1 items-center">
                        {[0, 0.2, 0.4].map((delay, i) => (
                          <motion.div
                            key={i}
                            className="w-2 h-2 rounded-full"
                            style={{ background: 'linear-gradient(135deg, #ff2d8e, #c026d3)' }}
                            animate={{ y: [0, -6, 0], scale: [1, 1.25, 1] }}
                            transition={{ duration: 0.75, repeat: Infinity, delay }}
                          />
                        ))}
                        <span className="text-xs text-pink-300/70 ml-1 italic">Aria is typing...</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Input */}
        <div className="p-4 pt-2">
          <div className="mx-auto max-w-2xl">
            {/* User identity badge */}
            <div className="flex items-center gap-2 mb-2 ml-1">
              <UserAvatar name="You" />
              <span className="text-xs text-muted-foreground/50 font-semibold">You</span>
            </div>

            <div
              className="relative rounded-3xl transition-all duration-300 group"
              style={{
                background: 'rgba(20,5,30,0.75)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                border: '1px solid rgba(255,45,142,0.2)',
              }}
            >
              {/* Focus glow ring */}
              <div
                className="absolute -inset-px rounded-3xl opacity-0 group-focus-within:opacity-100 pointer-events-none transition-opacity duration-500"
                style={{
                  background: 'linear-gradient(135deg, rgba(255,45,142,0.18), rgba(192,38,211,0.12), rgba(124,58,237,0.15))',
                  filter: 'blur(6px)',
                }}
              />

              <div className="relative flex items-end gap-2 p-2">
                <Textarea
                  ref={textareaRef}
                  data-testid="input-message"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Say something to Aria..."
                  className="min-h-[48px] max-h-52 resize-none border-0 bg-transparent px-4 py-3.5 focus-visible:ring-0 shadow-none text-[14.5px] font-semibold placeholder:text-muted-foreground/40"
                  rows={1}
                />
                <div className="pb-2 pr-1.5 shrink-0">
                  <motion.button
                    data-testid="button-send"
                    onClick={(e) => handleSend(e)}
                    disabled={!input.trim() || isStreaming}
                    whileTap={input.trim() && !isStreaming ? { scale: 0.85, rotate: -15 } : {}}
                    className={cn(
                      'h-11 w-11 rounded-2xl flex items-center justify-center transition-all duration-300',
                      input.trim() && !isStreaming
                        ? 'love-gradient text-white send-btn-glow'
                        : 'bg-white/5 text-white/20 cursor-not-allowed'
                    )}
                  >
                    {isStreaming
                      ? <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.1, repeat: Infinity, ease: 'linear' }}>
                          <Heart className="h-5 w-5 fill-pink-400 text-pink-400" />
                        </motion.div>
                      : <Send className="h-4.5 w-4.5" />
                    }
                  </motion.button>
                </div>
              </div>
            </div>
            <p className="text-center mt-2 text-[11px] text-muted-foreground/30 font-medium">
              Aria is an AI — always here, always caring ♡
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
