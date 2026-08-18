import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Sparkles,
  Users,
  BarChart3,
  Shield,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  Star,
  Zap,
  Brain,
  Flame,
  Menu,
  X,
  UploadCloud
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTourTab, setActiveTourTab] = useState<'reader' | 'groups' | 'ai' | 'analytics'>('reader');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-[#0b0d12] text-gray-100 font-sans selection:bg-amber-500/30 selection:text-amber-200">

      {/* ========================================================================= */}
      {/* 1. HEADER / NAVBAR                                                        */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#0b0d12]/80 border-b border-white/10 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full bg-[#0b0d12] rounded-[10px] flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <span className="font-serif-title text-2xl font-bold tracking-tight text-white">
              Di<span className="text-amber-400">Book</span>
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
            <a href="#features" className="hover:text-amber-400 transition-colors">Funcionalidades</a>
            <a href="#co-reading" className="hover:text-amber-400 transition-colors">Clubes & IA</a>
            <a href="#testimonials" className="hover:text-amber-400 transition-colors">Depoimentos</a>
            <a href="#pricing" className="hover:text-amber-400 transition-colors">Planos</a>
          </nav>

          {/* Action Buttons (Login / Register) */}
          <div className="hidden md:flex items-center gap-4">
            <button
              onClick={() => navigate('/login')}
              className="px-5 py-2.5 text-sm font-medium text-gray-200 hover:text-white transition-colors"
            >
              Entrar
            </button>

            <button
              onClick={() => navigate('/login?mode=register')}
              className="relative group overflow-hidden px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-semibold text-sm shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200"
            >
              <span className="relative z-10 flex items-center gap-2">
                Testar 14 Dias Grátis
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </span>
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5"
            aria-label="Alternar Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#131722] border-b border-white/10 px-4 pt-4 pb-6 space-y-4 animate-in slide-in-from-top-4 duration-200">
            <nav className="flex flex-col space-y-3 text-sm font-medium text-gray-300">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="hover:text-amber-400 py-1">Funcionalidades</a>
              <a href="#co-reading" onClick={() => setMobileMenuOpen(false)} className="hover:text-amber-400 py-1">Clubes & IA</a>
              <a href="#testimonials" onClick={() => setMobileMenuOpen(false)} className="hover:text-amber-400 py-1">Depoimentos</a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="hover:text-amber-400 py-1">Planos</a>
            </nav>
            <div className="pt-4 border-t border-white/10 flex flex-col gap-3">
              <button
                onClick={() => { setMobileMenuOpen(false); navigate('/login'); }}
                className="w-full py-2.5 text-center font-medium text-gray-300 bg-white/5 rounded-xl border border-white/10"
              >
                Entrar
              </button>
              <button
                onClick={() => { setMobileMenuOpen(false); navigate('/login?mode=register'); }}
                className="w-full py-2.5 text-center font-semibold text-black bg-gradient-to-r from-amber-500 to-amber-600 rounded-xl shadow-lg shadow-amber-500/20"
              >
                Testar 14 Dias Grátis
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ========================================================================= */}
      {/* 2. HERO SECTION                                                           */}
      {/* ========================================================================= */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-32 overflow-hidden">
        {/* Ambient Backlight Glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[400px] h-[400px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Hero Content Grid (Text + Animated 3D Reading Book) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

            {/* LEFT COLUMN: HERO TEXT & CTAS */}
            <div className="lg:col-span-7 text-center lg:text-left space-y-6">

              {/* Pill Badge */}
              {/*<div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs sm:text-sm font-medium backdrop-blur-md">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>14 Dias de Teste Grátis sem Compromisso</span>
              </div>*/}

              {/* Main Title */}
              <h1 className="font-serif-title text-4xl sm:text-6xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.1]">
                Sua biblioteca digital <br className="hidden sm:inline" />
                <span className="gradient-text-amber">inteligente, social</span> e sem limites
              </h1>

              {/* Subtitle */}
              <p className="text-base sm:text-xl text-gray-300 max-w-2xl mx-auto lg:mx-0 font-light leading-relaxed">
                Leia PDFs e EPUBs fluidamente, participe de salas de leitura coletiva em tempo real,
                tire dúvidas instantâneas com nossa IA Literária e acompanhe sua evolução diária.
              </p>

              {/* Hero CTAs */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <button
                  onClick={() => navigate('/login?mode=register')}
                  className="w-full sm:w-auto px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 bg-[length:200%_auto] hover:bg-right text-black font-bold text-base shadow-xl shadow-amber-500/30 hover:shadow-amber-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 flex items-center justify-center gap-3"
                >
                  <span>Testar 14 Dias Grátis</span>
                  <ArrowRight className="w-5 h-5" />
                </button>

                <a
                  href="#features-tour"
                  className="w-full sm:w-auto px-8 py-4 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 border border-white/10 font-semibold text-base transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <Zap className="w-5 h-5 text-amber-400" />
                  Explorar Recursos
                </a>
              </div>

              {/* Trust Micro Indicators */}
              <div className="pt-6 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs sm:text-sm text-gray-400 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Sem cartão de crédito inicial</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>14 Dias de Acesso Total</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Sincronizado na Nuvem</span>
                </div>
              </div>

            </div>

            {/* RIGHT COLUMN: ANIMATED 3D READING BOOK */}
            <div className="lg:col-span-5 relative perspective-book flex justify-center py-6 sm:py-10">

              {/* Glowing Aura Ring */}
              <div className="absolute inset-0 bg-gradient-to-tr from-amber-500/20 via-indigo-500/20 to-purple-500/20 rounded-full blur-3xl opacity-80 animate-pulse pointer-events-none" />

              {/* Top Floating Badge */}
              {/*<div className="absolute -top-2 right-4 z-30 px-3.5 py-2 rounded-2xl bg-[#131722]/90 border border-amber-500/30 text-xs font-semibold text-amber-300 shadow-xl backdrop-blur-md flex items-center gap-2 animate-float-gentle">
                <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                <span>Leitura Ativa • 240 pág/h</span>
              </div>*/}

              {/* Bottom Floating AI Badge */}
              {/*<div className="absolute -bottom-4 left-4 z-30 px-3.5 py-2 rounded-2xl bg-indigo-950/90 border border-indigo-500/40 text-xs font-semibold text-indigo-200 shadow-xl backdrop-blur-md flex items-center gap-2 animate-float-gentle" style={{ animationDelay: '1.5s' }}>
                <Brain className="w-4 h-4 text-indigo-400" />
                <span>IA Analisando Capítulo 4...</span>
              </div>*/}

              {/* 3D BOOK OBJECT CONTAINER */}
              <div className="book-container-3d relative w-72 sm:w-80 h-96 bg-[#161a24] rounded-r-2xl rounded-l-md border-y border-r border-white/10 shadow-2xl p-4 flex flex-col justify-between overflow-hidden">

                {/* Book Spine Shadow / Crease */}
                <div className="absolute top-0 bottom-0 left-0 w-6 bg-gradient-to-r from-black/80 via-black/40 to-transparent z-20 border-r border-white/5" />

                {/* Golden Bookmark Ribbon */}
                <div className="absolute top-0 left-10 w-3 h-28 bg-gradient-to-b from-amber-400 to-amber-600 z-20 shadow-md rounded-b-sm" />

                {/* Laser Scanning Reading Beam */}
                <div className="absolute left-6 right-4 h-1 bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 shadow-[0_0_12px_#f59e0b] z-20 animate-reading-beam pointer-events-none" />

                {/* Book Header */}
                <div className="pl-6 pt-2 pb-3 border-b border-white/10 flex items-center justify-between text-[11px] text-gray-400">
                  <span className="font-serif-title font-bold text-white text-xs">O Alquimista</span>
                  <span className="text-amber-400 font-mono">Pág 84</span>
                </div>

                {/* Open Book Content (Page text simulation) */}
                <div className="pl-6 py-4 space-y-3 flex-1 overflow-hidden relative">

                  {/* Glowing text snippet */}
                  <p className="text-xs font-serif text-gray-200 leading-relaxed italic border-l-2 border-amber-400 pl-2 bg-amber-500/10 rounded-r py-1">
                    "Quando você quer alguma coisa, todo o Universo conspira..."
                  </p>

                  {/* Simulated Text Lines */}
                  <div className="space-y-2 pt-1 opacity-80">
                    <div className="h-2 bg-gray-300/40 rounded-full w-full" />
                    <div className="h-2 bg-gray-300/30 rounded-full w-[90%]" />
                    <div className="h-2 bg-gray-300/30 rounded-full w-[95%]" />
                    <div className="h-2 bg-amber-400/40 rounded-full w-[70%]" />
                  </div>

                  <div className="space-y-2 pt-2 opacity-70">
                    <div className="h-2 bg-gray-300/30 rounded-full w-[85%]" />
                    <div className="h-2 bg-gray-300/30 rounded-full w-full" />
                    <div className="h-2 bg-gray-300/20 rounded-full w-[60%]" />
                  </div>

                  {/* 3D ANIMATED TURNING PAGE FLIP */}
                  <div className="animate-page-flip absolute top-0 bottom-0 right-0 left-6 bg-[#1b212f] border-l border-white/10 rounded-r-xl p-4 shadow-2xl overflow-hidden pointer-events-none">
                    <div className="h-2 bg-amber-300/40 rounded-full w-3/4 mb-3" />
                    <div className="space-y-2">
                      <div className="h-1.5 bg-gray-400/30 rounded-full w-full" />
                      <div className="h-1.5 bg-gray-400/20 rounded-full w-5/6" />
                      <div className="h-1.5 bg-gray-400/30 rounded-full w-4/5" />
                    </div>
                  </div>

                </div>

                {/* Book Footer */}
                <div className="pl-6 pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-gray-400">
                  <span>Capítulo 4 • 68%</span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" /> Sincronizado
                  </span>
                </div>

              </div>

            </div>

          </div>

          {/* Interactive Visual App Mockup */}
          <div className="mt-14 relative max-w-5xl mx-auto">
            {/* Outer Glow frame */}
            <div className="absolute -inset-1 bg-gradient-to-r from-amber-500/30 via-indigo-500/30 to-emerald-500/30 rounded-3xl blur-2xl opacity-70" />

            <div className="relative glass-panel rounded-2xl sm:rounded-3xl border border-white/15 overflow-hidden shadow-2xl bg-[#0f131d]/90">
              {/* Window Bar */}
              <div className="px-4 py-3 bg-[#161b26] border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500/80" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                  <div className="w-3 h-3 rounded-full bg-green-500/80" />
                  <span className="ml-2 text-xs font-mono text-gray-400 hidden sm:inline">digibook.app/read/o-alquimista</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20 font-medium">
                  <Flame className="w-3.5 h-3.5 fill-amber-400" />
                  <span>Leitura Ativa: 45 min hoje</span>
                </div>
              </div>

              {/* Reader Mockup Content */}
              <div className="p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                {/* Book Page Preview */}
                <div className="lg:col-span-8 bg-[#181e2b] p-6 sm:p-8 rounded-2xl border border-white/5 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/5">
                    <div className="flex items-center gap-3">
                      <BookOpen className="w-5 h-5 text-amber-400" />
                      <span className="font-serif-title font-bold text-white text-base">O Alquimista — Capítulo 4</span>
                    </div>
                    <span className="text-xs text-gray-400">Página 84 de 208</span>
                  </div>

                  <p className="text-sm sm:text-base text-gray-300 font-serif leading-relaxed italic border-l-2 border-amber-400 pl-4 py-1 bg-amber-500/5 rounded-r">
                    "Quando você quer alguma coisa, todo o Universo conspira para que você realize o seu desejo."
                  </p>

                  <p className="text-xs sm:text-sm text-gray-400 leading-relaxed font-light">
                    O rapaz começou a entender que as coisas simples são as mais extraordinárias, e só os sábios conseguem vê-las.
                    Enquanto olhava para o deserto, sentiu que a linguagem do mundo estava escrita no vento...
                  </p>

                  {/* AI Floating Card snippet inside reader */}
                  <div className="mt-4 p-4 rounded-xl bg-gradient-to-r from-indigo-950/60 to-purple-950/60 border border-indigo-500/30 flex items-start gap-3 shadow-lg">
                    <Brain className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <div className="text-xs space-y-1">
                      <span className="font-semibold text-indigo-300 block">Insight do Assistente IA:</span>
                      <p className="text-gray-300">
                        Neste capítulo, Paulo Coelho introduz o conceito de "Lenda Pessoal". A jornada de Santiago simboliza a busca pelo propósito individual.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Side Panel Mockup (Co-reading & Stats) */}
                <div className="lg:col-span-4 space-y-4">

                  {/* Co-Reading Card */}
                  <div className="p-4 rounded-xl bg-[#141924] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-white">
                      <span className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-400" />
                        Clube Filosofia Viva
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px]">AO VIVO</span>
                    </div>
                    <p className="text-xs text-gray-400">3 membros lendo este capítulo agora</p>
                    <div className="flex items-center gap-2 pt-1">
                      <div className="w-7 h-7 rounded-full bg-amber-500 flex items-center justify-center text-xs font-bold text-black">MS</div>
                      <div className="w-7 h-7 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white">LR</div>
                      <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center text-xs font-bold text-black">PA</div>
                      <span className="text-xs text-gray-400 font-medium ml-1">+12 no chat</span>
                    </div>
                  </div>

                  {/* Reading Progress Card */}
                  <div className="p-4 rounded-xl bg-[#141924] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between text-xs text-gray-300">
                      <span className="flex items-center gap-1.5 font-medium">
                        <BarChart3 className="w-4 h-4 text-amber-400" />
                        Progresso da Meta
                      </span>
                      <span className="font-bold text-amber-400">68%</span>
                    </div>
                    <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full w-[68%]" />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-400">
                      <span>Meta: 30 pág/dia</span>
                      <span>Ofensiva: 12 dias 🔥</span>
                    </div>
                  </div>

                </div>

              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. STATS BAR                                                              */}
      {/* ========================================================================= */}
      <section className="py-12 bg-[#0e1118] border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">

            <div className="space-y-1">
              <p className="text-3xl sm:text-4xl font-extrabold text-amber-400 font-serif-title">+50.000</p>
              <p className="text-xs sm:text-sm text-gray-400 font-medium">Livros em PDF e EPUB Lidos</p>
            </div>

            <div className="space-y-1">
              <p className="text-3xl sm:text-4xl font-extrabold text-indigo-400 font-serif-title">15.000+</p>
              <p className="text-xs sm:text-sm text-gray-400 font-medium">Leitores & Clubes Ativos</p>
            </div>

            <div className="space-y-1">
              <p className="text-3xl sm:text-4xl font-extrabold text-emerald-400 font-serif-title">99.8%</p>
              <p className="text-xs sm:text-sm text-gray-400 font-medium">Satisfação da Comunidade</p>
            </div>

            <div className="space-y-1 flex flex-col items-center justify-center">
              <div className="flex items-center gap-1 text-amber-400 justify-center">
                <Star className="w-5 h-5 fill-amber-400" />
                <Star className="w-5 h-5 fill-amber-400" />
                <Star className="w-5 h-5 fill-amber-400" />
                <Star className="w-5 h-5 fill-amber-400" />
                <Star className="w-5 h-5 fill-amber-400" />
              </div>
              <p className="text-xs sm:text-sm text-gray-400 font-medium mt-1">4.9/5 Avaliação Média</p>
            </div>

          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. INTERACTIVE FEATURE TOUR / DEMO TABS                                   */}
      {/* ========================================================================= */}
      <section id="features-tour" className="py-20 md:py-28 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center max-w-3xl mx-auto space-y-4 mb-14">
            <span className="text-amber-400 font-semibold text-xs tracking-wider uppercase">Demonstração Interativa</span>
            <h2 className="font-serif-title text-3xl sm:text-5xl font-bold text-white">
              Tudo o que você precisa para uma leitura épica
            </h2>
            <p className="text-gray-400 text-sm sm:text-base">
              Explore as 4 principais inovações que tornam o DigiBook a plataforma de leitura preferida por estudantes, clubes e apaixonados por livros.
            </p>
          </div>

          {/* Tabs Control */}
          <div className="flex justify-center mb-10 overflow-x-auto pb-2 scrollbar-none">
            <div className="inline-flex p-1.5 rounded-2xl bg-[#141924] border border-white/10 gap-2">
              <button
                onClick={() => setActiveTourTab('reader')}
                className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${activeTourTab === 'reader'
                  ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                <BookOpen className="w-4 h-4" />
                Leitor Inteligente
              </button>

              <button
                onClick={() => setActiveTourTab('groups')}
                className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${activeTourTab === 'groups'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                <Users className="w-4 h-4" />
                Salas de Leitura Coletiva
              </button>

              <button
                onClick={() => setActiveTourTab('ai')}
                className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${activeTourTab === 'ai'
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                <Brain className="w-4 h-4" />
                IA Literária
              </button>

              <button
                onClick={() => setActiveTourTab('analytics')}
                className={`px-5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 ${activeTourTab === 'analytics'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                <BarChart3 className="w-4 h-4" />
                Metas & Analytics
              </button>
            </div>
          </div>

          {/* Tab Content Display */}
          <div className="glass-panel p-6 sm:p-10 rounded-3xl border border-white/10 bg-[#131722]/90">
            {activeTourTab === 'reader' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif-title text-2xl sm:text-3xl font-bold text-white">
                    Leitor de EPUB e PDF Fluido & Sem Distrações
                  </h3>
                  <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
                    Desfrute de uma experiência de leitura limpa e personalizável. Alterne fontes, ajustando espaçamentos, margens e temas (escuro, claro, sépia). Marque páginas e crie notas vinculadas diretamente aos capítulos.
                  </p>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-gray-300">
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Suporte nativo a arquivos PDF e EPUB sem distorção</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Salvamento automático da última página lida na nuvem</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400" /> Destaque de trechos com marcadores coloridos</li>
                  </ul>
                </div>
                <div className="bg-[#1a202c] p-6 rounded-2xl border border-white/10 space-y-4">
                  <div className="flex items-center justify-between text-xs text-gray-400">
                    <span>Modo de Leitura Ativo</span>
                    <span className="text-amber-400 font-mono">Fonte: Merriweather 16px</span>
                  </div>
                  <div className="p-4 bg-[#11151f] rounded-xl border border-white/5 space-y-3 font-serif">
                    <p className="text-amber-300 text-sm font-bold">Capítulo II — O Despertar</p>
                    <p className="text-gray-300 text-xs sm:text-sm leading-relaxed">
                      "Não há nada de errado em mudar de ideia quando você aprende algo novo. O conhecimento é dinâmico, assim como a própria jornada..."
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-400 text-xs">Nota: Conceito chave no Cap. 2</span>
                    <span className="px-3 py-1 rounded-lg bg-indigo-500/20 text-indigo-400 text-xs">Pág 42</span>
                  </div>
                </div>
              </div>
            )}

            {activeTourTab === 'groups' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                    <Users className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif-title text-2xl sm:text-3xl font-bold text-white">
                    Salas de Leitura Coletiva & Chat ao Vivo
                  </h3>
                  <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
                    Transforme a leitura em uma experiência social. Crie clubes de leitura privados ou públicos, defina metas semanais de capítulos e comente o livro em tempo real com outros membros.
                  </p>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-gray-300">
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-indigo-400" /> Chat sincronizado sem spoilers por capítulo</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-indigo-400" /> Cronograma de leitura em grupo com lembretes</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-indigo-400" /> Ranking dos leitores mais engajados do clube</li>
                  </ul>
                </div>
                <div className="bg-[#1a202c] p-6 rounded-2xl border border-white/10 space-y-4">
                  <div className="flex items-center justify-between pb-2 border-b border-white/10">
                    <span className="text-sm font-bold text-white flex items-center gap-2">
                      <Users className="w-4 h-4 text-indigo-400" /> Clube Clássicos Sci-Fi
                    </span>
                    <span className="text-xs bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded">18 Leitores</span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="bg-[#11151f] p-3 rounded-lg border border-white/5">
                      <span className="font-bold text-amber-400">Lucas M.:</span>
                      <p className="text-gray-300 mt-1">Gente, que reviravolta no capítulo 6! Ninguém imaginava isso...</p>
                    </div>
                    <div className="bg-[#11151f] p-3 rounded-lg border border-white/5">
                      <span className="font-bold text-indigo-400">Beatriz R.:</span>
                      <p className="text-gray-300 mt-1">Concordo totalmente! A teoria que conversamos ontem bateu certinho.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTourTab === 'ai' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                    <Brain className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif-title text-2xl sm:text-3xl font-bold text-white">
                    Assistente de IA Literário Inteligente
                  </h3>
                  <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
                    Ficou com dúvida em um termo histórico ou trecho denso? Nosso assistente de IA lê e interpreta o livro junto com você, respondendo perguntas, gerando resumos por capítulo e sugerindo obras semelhantes.
                  </p>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-gray-300">
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-purple-400" /> Resumos instantâneos de capítulos longos</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-purple-400" /> Análise de personagens, contexto histórico e temas</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-purple-400" /> Geração de perguntas para fixar a leitura (Quizzes)</li>
                  </ul>
                </div>
                <div className="bg-[#1a202c] p-6 rounded-2xl border border-white/10 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-purple-300 font-semibold">
                    <Sparkles className="w-4 h-4" /> Pergunte à IA sobre o Livro
                  </div>
                  <div className="p-3 bg-[#11151f] rounded-xl border border-white/5 text-xs text-gray-300">
                    <span className="text-gray-400">Você:</span> "Qual o significado da metáfora da biblioteca no capítulo 3?"
                  </div>
                  <div className="p-3 bg-purple-950/40 rounded-xl border border-purple-500/30 text-xs text-purple-200 leading-relaxed">
                    <span className="font-bold text-purple-400">IA DigiBook:</span> "A biblioteca simboliza o infinito conhecimento humano e a busca ininterrupta pela verdade interior..."
                  </div>
                </div>
              </div>
            )}

            {activeTourTab === 'analytics' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <BarChart3 className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif-title text-2xl sm:text-3xl font-bold text-white">
                    Metas Diárias, Streaks & Relatórios
                  </h3>
                  <p className="text-gray-300 text-sm sm:text-base leading-relaxed">
                    Construa um hábito inabalável de leitura. Defina metas diárias de minutos ou páginas, acompanhe sua sequência diária (streak), ganhe badges de conquista e visualize relatórios avançados de desempenho.
                  </p>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-gray-300">
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Medição precisa de velocidade de leitura e estimativa de conclusão</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Sistema de ofensivas (Streaks) com alertas motivacionais</li>
                    <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Gráficos de leitura semanal e mensal</li>
                  </ul>
                </div>
                <div className="bg-[#1a202c] p-6 rounded-2xl border border-white/10 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-[#11151f] rounded-xl border border-white/5">
                      <span className="text-gray-400 text-xs">Páginas Lidas este mês</span>
                      <p className="text-xl font-bold text-emerald-400 mt-1">428 pág</p>
                    </div>
                    <div className="p-3 bg-[#11151f] rounded-xl border border-white/5">
                      <span className="text-gray-400 text-xs">Sequência (Streak)</span>
                      <p className="text-xl font-bold text-amber-400 mt-1">15 Dias 🔥</p>
                    </div>
                  </div>
                  <div className="p-4 bg-[#11151f] rounded-xl border border-white/5">
                    <div className="flex justify-between text-xs text-gray-300 mb-2">
                      <span>Meta de 2026 (24 Livros)</span>
                      <span className="font-bold text-emerald-400">14/24</span>
                    </div>
                    <div className="w-full h-2 bg-black/50 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 w-[58%]" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. ALL FEATURES GRID                                                      */}
      {/* ========================================================================= */}
      <section id="features" className="py-20 bg-[#0d1017]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">

          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-amber-400 font-semibold text-xs tracking-wider uppercase">Recursos Completos</span>
            <h2 className="font-serif-title text-3xl sm:text-5xl font-bold text-white">
              Engenharia pensada para quem ama ler
            </h2>
            <p className="text-gray-400 text-sm sm:text-base">
              Combine o poder da tecnologia com a simplicidade da boa leitura.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">

            {/* Feature 1 */}
            <div className="glass-panel glass-panel-hover p-8 rounded-3xl border border-white/10 bg-[#131722]/80 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Leitor EPUB & PDF Profissional</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Suporte nativo a formatos de e-book e documentos. Controle fontes, tamanhos, contraste e marque páginas com extrema precisão.
              </p>
            </div>

            {/* Feature 2 */}
            <div id="co-reading" className="glass-panel glass-panel-hover p-8 rounded-3xl border border-white/10 bg-[#131722]/80 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Clubes de Leitura em Tempo Real</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Crie salas de leitura coletiva para discutir capítulos específicos, trocar impressões e acompanhar a evolução dos participantes.
              </p>
            </div>

            {/* Feature 3 */}
            <div id="ai-assistant" className="glass-panel glass-panel-hover p-8 rounded-3xl border border-white/10 bg-[#131722]/80 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                <Brain className="w-6 h-6" />
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">IA Literária Conversacional</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Tire dúvidas contextuais sobre os livros, receba resumos inteligentes, análises de personagens e explicações de vocabulário denso.
              </p>
            </div>

            {/* Feature 4 */}
            <div id="analytics" className="glass-panel glass-panel-hover p-8 rounded-3xl border border-white/10 bg-[#131722]/80 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Metas & Gamificação de Leitura</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Mantenha suas sequências (streaks) diárias ativas, ganhe insígnias de conquista e acompanhe relatórios visuais detalhados.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="glass-panel glass-panel-hover p-8 rounded-3xl border border-white/10 bg-[#131722]/80 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
                <UploadCloud className="w-6 h-6" />
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Upload & Nuvem Privada</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Faça upload do seu acervo pessoal de livros e apostilas. Seus arquivos ficam salvos de forma segura e sincronizados em qualquer tela.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="glass-panel glass-panel-hover p-8 rounded-3xl border border-white/10 bg-[#131722]/80 space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Segurança & Privacidade</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Infraestrutura robusta conectada ao Supabase com criptografia e isolamento total das suas notas e acervo.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. HOW IT WORKS (3 SIMPLE STEPS)                                          */}
      {/* ========================================================================= */}
      <section className="py-20 md:py-28 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">

          <div className="text-center max-w-2xl mx-auto space-y-4">
            <span className="text-amber-400 font-semibold text-xs tracking-wider uppercase">Jornada Simples</span>
            <h2 className="font-serif-title text-3xl sm:text-5xl font-bold text-white">Como começar em 3 passos</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">

            {/* Step 1 */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 relative flex flex-col items-center text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center font-serif-title font-extrabold text-amber-400 text-xl">
                01
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Teste 14 Dias Grátis</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Cadastre-se em 30 segundos e aproveite 14 dias de acesso completo sem necessidade de cartão imediato.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 relative flex flex-col items-center text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center font-serif-title font-extrabold text-indigo-400 text-xl">
                02
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Adicione seus Livros</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Faça o upload dos seus PDFs e EPUBs favoritos ou explore as sugestões da comunidade.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 relative flex flex-col items-center text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center font-serif-title font-extrabold text-emerald-400 text-xl">
                03
              </div>
              <h3 className="font-serif-title text-xl font-bold text-white">Leia, Aprenda & Compartilhe</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                Use a IA para tirar dúvidas, mantenha suas metas de leitura e conecte-se com outros leitores.
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. TESTIMONIALS / DEPOIMENTOS                                             */}
      {/* ========================================================================= */}
      <section id="testimonials" className="py-20 bg-[#0e1118] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">

          <div className="text-center max-w-2xl mx-auto space-y-4">
            <span className="text-amber-400 font-semibold text-xs tracking-wider uppercase">Prova Social</span>
            <h2 className="font-serif-title text-3xl sm:text-5xl font-bold text-white">
              O que dizem os nossos leitores
            </h2>
            <p className="text-gray-400 text-sm sm:text-base">
              Milhares de leitores e clubes do livro já transformaram sua rotina com o DigiBook.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {/* Testimonial 1 */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex gap-1 text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
                <p className="text-gray-300 text-sm italic leading-relaxed">
                  "O DigiBook revolucionou o nosso clube de leitura! Conseguimos ler os capítulos juntos e o chat sincronizado evitou qualquer tipo de spoiler. Além disso, o assistente de IA é fantástico para explicar contextos históricos."
                </p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center font-bold text-black text-sm">
                  MS
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Mariana Silva</h4>
                  <p className="text-xs text-gray-400">Fundadora do Clube Literário SP</p>
                </div>
              </div>
            </div>

            {/* Testimonial 2 */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex gap-1 text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
                <p className="text-gray-300 text-sm italic leading-relaxed">
                  "Eu tinha muita dificuldade em manter a constância de leitura durante a faculdade. O sistema de metas diárias e streaks do DigiBook me fez ler 18 livros no ano passado!"
                </p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-indigo-300 flex items-center justify-center font-bold text-white text-sm">
                  CE
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Carlos Eduardo</h4>
                  <p className="text-xs text-gray-400">Estudante de Medicina</p>
                </div>
              </div>
            </div>

            {/* Testimonial 3 */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex gap-1 text-amber-400">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                  <Star className="w-4 h-4 fill-amber-400" />
                </div>
                <p className="text-gray-300 text-sm italic leading-relaxed">
                  "O leitor de PDF/EPUB é extremamente rápido e responsivo. Faço minhas anotações direto na plataforma e sincronizo perfeitamente no computador e no tablet."
                </p>
              </div>
              <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500 to-emerald-300 flex items-center justify-center font-bold text-black text-sm">
                  FS
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Fernanda Santos</h4>
                  <p className="text-xs text-gray-400">Professora & Leitora Assídua</p>
                </div>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 8. PRICING PLANS / PREÇOS                                                 */}
      {/* ========================================================================= */}
      <section id="pricing" className="py-20 md:py-28 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">

          <div className="text-center max-w-3xl mx-auto space-y-4">
            <span className="text-amber-400 font-semibold text-xs tracking-wider uppercase">Planos Transparentes</span>
            <h2 className="font-serif-title text-3xl sm:text-5xl font-bold text-white">
              Escolha o plano ideal para a sua leitura
            </h2>
            <p className="text-gray-400 text-sm sm:text-base">
              Experimente qualquer plano por <strong className="text-amber-400">14 dias totalmente grátis</strong>, sem necessidade de cartão de crédito inicial.
            </p>

            {/* Toggle Annual/Monthly */}
            <div className="pt-4 flex items-center justify-center gap-4">
              <span className={`text-sm ${billingCycle === 'monthly' ? 'text-white font-semibold' : 'text-gray-400'}`}>
                Cobrança Mensal
              </span>
              <button
                onClick={() => setBillingCycle(billingCycle === 'monthly' ? 'annual' : 'monthly')}
                className="w-14 h-8 rounded-full bg-[#1c2232] border border-white/10 p-1 relative transition-colors focus:outline-none"
              >
                <div className={`w-6 h-6 rounded-full bg-amber-400 transition-transform ${billingCycle === 'annual' ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
              <span className={`text-sm flex items-center gap-1.5 ${billingCycle === 'annual' ? 'text-white font-semibold' : 'text-gray-400'}`}>
                Cobrança Anual
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold">
                  20% OFF
                </span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">

            {/* Plan 1: Básico */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-title text-2xl font-bold text-white">Básico</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-bold">
                    14 Dias Grátis
                  </span>
                </div>
                <p className="text-xs text-gray-400">Ideal para iniciar sua jornada de leitura digital.</p>
                <div className="pt-2">
                  <span className="text-4xl font-extrabold text-white font-serif-title">
                    {billingCycle === 'annual' ? 'R$ 7,99' : 'R$ 9,99'}
                  </span>
                  <span className="text-gray-400 text-xs"> / mês após o teste</span>
                </div>
                <ul className="space-y-3 pt-4 text-xs sm:text-sm text-gray-300 border-t border-white/5">
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Upload de até 10 livros (PDF/EPUB)</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Leitor fluido completo</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> IA Literária (25 perguntas/mês)</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Participação em 2 Clubes de Leitura</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Metas diárias de leitura & streaks</li>
                </ul>
              </div>

              <button
                onClick={() => navigate('/login?mode=register')}
                className="w-full py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm border border-white/10 transition-colors"
              >
                Testar Básico por 14 Dias Grátis
              </button>
            </div>

            {/* Plan 2: Pro Literário (Featured) */}
            <div className="p-8 rounded-3xl bg-gradient-to-b from-[#1c2232] to-[#131722] border-2 border-amber-500/50 flex flex-col justify-between space-y-6 relative shadow-2xl shadow-amber-500/10">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-amber-500 to-amber-400 text-black text-xs font-bold tracking-wide uppercase shadow-md">
                Mais Popular • 14 Dias Grátis
              </div>

              <div className="space-y-4 pt-2">
                <h3 className="font-serif-title text-2xl font-bold text-white">Pro Literário</h3>
                <p className="text-xs text-gray-400">Para leitores assíduos que buscam o máximo desempenho.</p>
                <div className="pt-2">
                  <span className="text-4xl font-extrabold text-amber-400 font-serif-title">
                    {billingCycle === 'annual' ? 'R$ 15,19' : 'R$ 18,99'}
                  </span>
                  <span className="text-gray-400 text-xs"> / mês após o teste</span>
                </div>
                <ul className="space-y-3 pt-4 text-xs sm:text-sm text-gray-300 border-t border-white/10">
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Acervo e uploads ilimitados</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> IA Literária ilimitada com Gemini Pro</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Participação em clubes ilimitados</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Relatórios e gráficos de leitura avançados</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Suporte prioritário 24/7</li>
                </ul>
              </div>

              <button
                onClick={() => navigate('/login?mode=register')}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-sm shadow-lg shadow-amber-500/25 hover:shadow-amber-500/40 hover:scale-[1.01] transition-all"
              >
                Testar Pro por 14 Dias Grátis
              </button>
            </div>

            {/* Plan 3: Comunidade & Clube */}
            <div className="p-8 rounded-3xl bg-[#131722] border border-white/10 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif-title text-2xl font-bold text-white">Comunidade & Clube</h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-bold">
                    14 Dias Grátis
                  </span>
                </div>
                <p className="text-xs text-gray-400">Para criadores e líderes de clubes de leitura.</p>
                <div className="pt-2">
                  <span className="text-4xl font-extrabold text-white font-serif-title">
                    {billingCycle === 'annual' ? 'R$ 23,99' : 'R$ 29,99'}
                  </span>
                  <span className="text-gray-400 text-xs"> / mês após o teste</span>
                </div>
                <ul className="space-y-3 pt-4 text-xs sm:text-sm text-gray-300 border-t border-white/5">
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Tudo do Plano Pro Literário</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Criação e gestão de Clubes Ilimitados</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Co-reading HD com salas sincronizadas ao vivo</li>
                  <li className="flex items-center gap-3"><CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" /> Exportação de resumos em PDF</li>
                </ul>
              </div>

              <button
                onClick={() => navigate('/login?mode=register')}
                className="w-full py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm border border-white/10 transition-colors"
              >
                Testar Clube por 14 Dias Grátis
              </button>
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 9. FAQ ACCORDION                                font-bold                  */}
      {/* ========================================================================= */}
      <section id="faq" className="py-20 bg-[#0d1017]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">

          <div className="text-center space-y-3">
            <span className="text-amber-400 font-semibold text-xs tracking-wider uppercase">Dúvidas Frequentes</span>
            <h2 className="font-serif-title text-3xl sm:text-4xl font-bold text-white">
              Perguntas & Respostas
            </h2>
          </div>

          <div className="space-y-4">

            {[
              {
                q: "Como funciona o período de teste grátis de 14 dias?",
                a: "Ao criar sua conta, você recebe automaticamente 14 dias de teste completo em qualquer plano sem precisar cadastrar cartão de crédito imediatamente."
              },
              {
                q: "Quais formatos de arquivos posso fazer upload?",
                a: "O DigiBook possui suporte nativo para arquivos nos formatos PDF e EPUB com salvamento imediato do progresso na nuvem."
              },
              {
                q: "Como a IA Literária funciona durante a leitura?",
                a: "Nossa IA conversa diretamente com você com base no contexto do livro aberto. Ela tira dúvidas sobre capítulos, resume trechos densos e explica termos complexos de forma didática."
              },
              {
                q: "Posso criar meu próprio clube de leitura com amigos?",
                a: "Com certeza! Você pode criar grupos públicos ou privados, definir um cronograma de leitura semanal e interagir via chat sincronizado por capítulo."
              },
              {
                q: "Meus livros e marcações estão seguros?",
                a: "Sim. Toda a nossa infraestrutura utiliza autenticação e armazenamento criptografado no Supabase, garantindo total privacidade dos seus arquivos e anotações."
              },
              {
                q: "Posso cancelar ou alterar meu plano quando quiser?",
                a: "Sim, não há fidelidade. Você pode alterar ou cancelar sua assinatura a qualquer momento diretamente pelo seu painel de perfil."
              }
            ].map((faq, idx) => (
              <div
                key={idx}
                className="glass-panel rounded-2xl border border-white/10 bg-[#131722]/90 overflow-hidden transition-all"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 font-semibold text-white text-base hover:text-amber-400 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${openFaqIndex === idx ? 'rotate-180 text-amber-400' : ''}`} />
                </button>
                {openFaqIndex === idx && (
                  <div className="px-6 pb-6 text-sm text-gray-300 leading-relaxed border-t border-white/5 pt-4">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 10. FINAL CTA BANNER                                                      */}
      {/* ========================================================================= */}
      <section className="py-20 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative rounded-3xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 p-8 sm:p-14 text-black overflow-hidden shadow-2xl">
            {/* Background pattern circles */}
            <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-white/20 blur-2xl pointer-events-none" />

            <div className="relative z-10 max-w-3xl space-y-6">
              <h2 className="font-serif-title text-3xl sm:text-5xl font-extrabold tracking-tight">
                Pronto para revolucionar a sua forma de ler?
              </h2>
              <p className="text-base sm:text-lg text-black/80 font-medium leading-relaxed">
                Junte-se a milhares de leitores que já estão transformando livros em conhecimento com suporte de IA e comunidades engajadas.
              </p>

              <div className="pt-2 flex flex-col sm:flex-row gap-4">
                <button
                  onClick={() => navigate('/login?mode=register')}
                  className="px-8 py-4 rounded-xl bg-black text-white font-bold text-base shadow-xl hover:bg-gray-900 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                >
                  <span>Testar 14 Dias Grátis Agora</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 11. FOOTER                                                                */}
      {/* ========================================================================= */}
      <footer className="bg-[#08090d] border-t border-white/10 py-12 text-gray-400 text-xs sm:text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">

            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-amber-300 p-0.5">
                <div className="w-full h-full bg-[#0b0d12] rounded-[6px] flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-amber-400" />
                </div>
              </div>
              <span className="font-serif-title text-xl font-bold text-white tracking-tight">
                Di<span className="text-amber-400">Book</span>
              </span>
            </div>

            {/* Quick Links */}
            <div className="flex flex-wrap justify-center gap-6 text-xs text-gray-400">
              <a href="#features" className="hover:text-white transition-colors">Funcionalidades</a>
              <a href="#co-reading" className="hover:text-white transition-colors">Clubes & IA</a>
              <a href="#testimonials" className="hover:text-white transition-colors">Depoimentos</a>
              <a href="#pricing" className="hover:text-white transition-colors">Planos</a>
            </div>

            {/* Copyright */}
            <p className="text-gray-500 text-xs">
              © {new Date().getFullYear()} DigiBook Plataforma. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>

    </div>
  );
};
