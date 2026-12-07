% bee10 – Mutopia Project (Magnus Lewis-Smith), Public Domain
\version "2.18.2"

\include "english.ly"
\version "2.18.2"

paperOFF = { \set Score.skipTypesetting = ##t }
paperON = { \set Score.skipTypesetting = ##f }

myBreak =  {}
%% myBreak =  { \break }

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%% slur attachments (once)
oahh =  { \once\override Slur.attachment = #'(head . head) }
oahs =  { \once\override Slur.attachment = #'(head . stem) }
oash =  { \once\override Slur.attachment = #'(stem . head) }
oass =  { \once\override Slur.attachment = #'(stem . stem) }

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%% CHANGE STAFF
%% -- Requires that staves are defined as
%%    \context Staff = "rh" {}
%%    \context Staff = "lh" {}
csrh = { \change Staff = "rh" }
cslh = { \change Staff = "lh" }

ottavaOn = \ottava #1
ottavaOff = \ottava #0

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%% rewrite some spanners (see /usr/share/lilypond/2.2.2/ly/spanners-init.ly)
crescTextCresc = {
    \set crescendoText = \markup { \italic "cresc." }
    \set crescendoSpanner = #'text
    \set decrescendoText = \markup { \italic "decr." }
    \set decrescendoSpanner = #'text
}
dimTextDecresc = {
    \crescTextCresc
}
dimTextDim = {
    \crescTextCresc
    \set decrescendoText = \markup { \italic "dim." }
    \set decrescendoSpanner = #'text
}
crescHairpin = {
    \unset crescendoText
    \unset crescendoSpanner
    \unset decrescendoText
    \unset decrescendoSpanner
}
noCrescSpanner = {
    \set crescendoSpanner = #'none
    \set decrescendoSpanner = #'none
}


%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%% simpler sustain commands (spanners-init.ly again)
ped = #(make-span-event 'SustainEvent START)
pup =  #(make-span-event 'SustainEvent STOP)

%For partial measures after begining of piece
partialA = \set Timing.measurePosition = #(ly:make-moment 7/8)

posHairpinA = \once \override Hairpin.extra-offset = #'( 0 . 0 ) 
posBeamA = \once \override Beam.positions = #'(1.2 . -1.0)

%Modify beat structure
setBeatStructureHalf = {
  \set Voice.baseMoment = #(ly:make-moment 1/2)
  \set Voice.beatStructure = #'(1)
}
setBeatStructureQuarter = {
  \set Voice.baseMoment = #(ly:make-moment 1/4)
  \set Voice.beatStructure = #'(1 1)
}

setCalandoSpanner = {
  \override TextSpanner.bound-details.left.text = "cal "
  \override TextSpanner.bound-details.right.text = " ando"
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%% OVERRIDE THE DYNAMICS STUFF -- defaults don't look nice on the dynamics staff
cresc = \markup{\italic cresc.}
dim = \markup{\italic dimin.}
ppppp = \markup{\dynamic ppppp}
pppp = \markup{\dynamic pppp}
ppp = \markup{\dynamic ppp}
pp = \markup{\dynamic pp}
p = \markup{\dynamic p}
mp = \markup{\dynamic mp}
%mf = \markup{\dynamic mf}
%f = \markup{\dynamic f}
%ff = \markup{\dynamic ff}
%fff = \markup{\dynamic fff}
ffff = \markup{\dynamic ffff}
fp = \markup{\dynamic fp}
sf = \markup{\dynamic sf}
sfp = \markup{\dynamic sfp}
sff = \markup{\dynamic sff}
sfz = \markup{\dynamic sfz}
fz = \markup{\dynamic fz}
sp = \markup{\dynamic sp}
spp = \markup{\dynamic spp}
rfz = \markup{\dynamic rfz}
deprecatedcresc = \markup { \italic "cresc." }
deprecateddim = \markup { \italic "dimin." }


%% Useful comment:
%%         > The <<{...} \\ {...} \\ ... >> feature that you use is a bit more
%%         > intelligent then you probably have realized. This construct is
%%         > equivalent to
%%         > << \context Voice = 1 {\voiceOne ...}
%%         >    \context Voice = 2 {\voiceTwo ...}
%%         >    \context Voice = 3 {\voiceThree ...}
%%         >    \context Voice = 4 {\voiceFour ...} >>
%%         > Which means, first of all, that the different voices are put
%%         > in separate Voice contexts, each of which can have separate
%%         > properties. Secondly, the \voiceOne, ..., \voiceFour provide the
%%         > following:
%%         >
%%         > \VoiceOne:   Direction upwards, keep horizontal position at collisions
%%         > \VoiceTwo:   Direction downwards, keep horizontal position at collisions
%%         > \VoiceThree: Direction upwards, move horizontally at collisions
%%         > \VoiceFour:  Direction downwards, move horizontally at collisions
%%         >
%%         > (the direction is the direction of both slurs, ties, stems,
%%         > articulations and so on).


%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% PART A : BARS 1-24  0'00-0'19
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\version "2.18.2"

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% RIGHT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
rhA =  \relative b' {
    \clef treble
    \key g \major
    \setBeatStructureQuarter
    
%%% 1-6
    b4( d8-.) d-. | g-. g-. b4->( | d16 c d c a8-.) r |
    d16( c d c a8-.) r | b,4( d8-.) d-. | g-. g-. b4->( |
%%% 7-13
    d16 c d c a8-.) a16( b | g4-.) r |
    b16 a g fs e fs g a | 
    b8-. b-. e4-> |
    e16( ds e ds b8-.) r |
    e16( ds e ds b8-.) r |
    b16 a g fs e fs g a |
%%% 14-21
    b8-. b-. e4-> |
    << { s4.\startTrillSpan \afterGrace s8 { b16\stopTrillSpan [ cs ] } } \\ 
       { cs2 } >> |
    d4 d, |
    b4 d8 d | g g b4 | d16 c! d c a4-> |
    d16 c d c a4-> | b,4 d8 d |
%%% 22-24
    g g b4 | d16 c d c a8 a16 b | g4 r |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% LEFT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
lhA =  \relative g {
    \clef bass
    \key g \major
    \setBeatStructureHalf
%%% 1-6
    <g b d>8 <g b d> <g b d> <g b d> | <g b d> <g b d> <g b d> <g b d> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d> <g b d> <g b d> <g b d> | <g b d> <g b d> <g b d> <g b d> |
%%% 7-13
    <g c d fs>8 <g c d fs> <g c d fs> <g c d fs> |
    <g b d g> <g b> <g b> <g b> |
    <e g b> <e g b> <e g b> <e g b> | <e g b> <e g b> <e g b> <e g b> |
    <b fs' a b> <b fs' a b> <b fs' a b> <b fs' a b> |
    <b fs' a b> <b fs' a b> <b fs' a b> <b fs' a b> |
    <e g b> <e g b> <e g b> <e g b> |
%%% 14-21
    <e g b>8 <e g b> <e g b> <e g b> |
    <a, e' g a> <a e' g a> <a e' g a> <a e' g a> |
    <d fs a> <d fs a> <d fs a> <d fs a> |
    <g, b d g> <g b d g> <g b d g> <g b d g> |
    <g b d g> <g b d g> <g b d g> <g b d g> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d g> <g b d g> <g b d g> <g b d g> |
%%% 22-24
    <g b d g>8 <g b d g> <g b d g> <g b d g> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d g>4 g |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% DYNAMICS PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
dynA =  {
%%% 1-6
    \mark\markup{\bold "Allegro vivace"}
    s8_\p s s s | s2*5 |
    \myBreak
%%% 7-13
    s2*6 | s8 s s_\deprecatedcresc s |
    \myBreak
%%% 14-21
    s2*3 | s8_\f s s s | s2*4 |
    \myBreak
%%% 22-24
    s2*3 |
%%% END
}


%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% PART B : BARS 25-82  0'19-1'19
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\version "2.18.2"

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% RIGHT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
rhB =  \relative b'' {
%%% 25-27
    b16 a g fs e fs g e | ds e fs ds b cs ds b | g a b g e fs g e |
%%% 28-33
    ds e fs ds b cs ds b |
    \cslh\voiceOne\clef bass
    g a b g e fs g e |
    cs d! e fs g a b cs |
    \csrh\oneVoice\clef treble
    d e fs g a b c! cs |
    d e fs g a b c! a |
    <b b,>4( d,8-.) d-. |
%%% 34-40
    g-. g-. b4->( | d16 c d c a8-.) r |
    d16( c d c a8-.) r | b,4( d8-.) d-. | g-. g-. b4->( |
    d16 c d c a8-.) a16( b | g4) r |
%%% 41-47
    b16 a g fs e fs g a |
    b8-. b-. e4-> |
    e16( ds e ds b8-.) r |
    e16( ds e ds b8-.) r |
    b16 a g fs e fs g a |
    b8-. b-. e4-> |
    << { cs2 | }
       { s4.^\startTrillSpan \afterGrace s8 { b16\stopTrillSpan [ cs ] } } >>
%%% 48-54
    d4 d, |
    b4 d8 d |
    g g b4 |
    d16 c! d c a8 r |
    d16 c d c a8 r |
    b,4 d8 d |
    g g b4 |
%%% 55-60
    d16 c d c a8 a16 b | g4 r8 d |
    \key bf \major
    \repeat volta 2 {
        bf'16 d g, bf d, g bf, d |
        ef g c, ef g, c ef, g |
        a' c f, a c, f a, c |
        d f bf, d f, bf d, f |
%%% 61-66
        f''16 d bf d f, bf d, f |
        c ef g, c ef, g c, ef |
        d f bf, d c ef a, c |
    }
    \alternative {
        { bf4 r8 d' | }
        { bf,4 r8 f'' | }
    }
    \repeat volta 2 {
        f'16 d bf d f, bf d, f |
%%% 67-72
        b,16 d f, b d, f b, d |
        ef'' c g c ef, g d g |
        cs, e g, cs e, g cs, e |
        d fs a fs d' a fs' d |
        g d bf! d g, bf d, g |
        ef! g c, ef a, c fs, a |
    }
%%% 73-79
    \alternative {
        { g4 r8 f''! | }
        { g,,16 d' bf d g,8 r | }
    }
    \setBeatStructureHalf
    <g bf>8 <g bf> <g bf> <g bf> |
    <g bf> <g bf> <g bf> <g bf> |
    <af bf> <af bf> <af bf> <af bf> |
    <af bf> <af bf> <af bf> <af bf> |
    ef'4( g8-.) g-. |
%%% 80-82
    bf8-. bf-. ef4 |
    d16( cs d cs g'4) |
    d16( c! d c a'!4) |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% LEFT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
lhB =  \relative e, {
%%% 25-27
    <e g b e>8 <e g b e> r <e g b e> |
    <b' fs' a> <b fs' a> r <b fs' a> |
    <e g> <e g> r <e g> |
%%% 28-33
    b b r b |
    \voiceTwo
    e, e r e | <a a,> <a a,> r a |
    \oneVoice
    d4 <a e' g> | <d fs> r |
    <g b d>8 <g b d> <g b d> <g b d> |
%%% 34-40
    <g b d> <g b d> <g b d> <g b d> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d> <g b d> <g b d> <g b d> |
    <g b d> <g b d> <g b d> <g b d> |
    <g c d fs>8 <g c d fs> <g c d fs> <g c d fs> |
    <g b d g> <g b> <g b> <g b> |
%%% 41-47
    <e g b> <e g b> <e g b> <e g b> |
    <e g b> <e g b> <e g b> <e g b> |
    <b fs' a b> <b fs' a b> <b fs' a b> <b fs' a b> |
    <b fs' a b> <b fs' a b> <b fs' a b> <b fs' a b> |
    <e g b> <e g b> <e g b> <e g b> |
    <e g b>8 <e g b> <e g b> <e g b> |
    <a, e' g a> <a e' g a> <a e' g a> <a e' g a> |
%%% 48-54
    <d fs a> <d fs a> <d fs a> <d fs a> |
    <g, b d g> <g b d g> <g b d g> <g b d g> |
    <g b d g> <g b d g> <g b d g> <g b d g> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d g> <g b d g> <g b d g> <g b d g> |
    <g b d g>8 <g b d g> <g b d g> <g b d g> |
%%% 55-60
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d g>4 g |
    \key bf \major
    \repeat volta 2 {
        <g bf d g>8 <g bf d g> r <g bf d g> |
        <c ef g> <c ef g> r <c ef g> |
        <f, a c f> <f a c f> r <f a c f> |
        <bf d f> <bf d f> r <bf d f> |
%%% 61-66
        <d d,>8 <d d,> r <d d,> |
        <ef ef,> <ef ef,> r <ef ef,> |
        <f f,> r f, r |
    }
    \alternative {
        { r16 bf[ d c] bf c bf a | }
        { r16 bf[ d f] bf8 r | }
    }
    \repeat volta 2 {
        <bf bf,>4. <af af,>8 |
%%% 67-72
        <g g,>4 r8 <g g,> |
        <c c,>4 r8 <bf! bf,!> |
        <a! a,!>4 r8 <a, a,> |
        <d d,>4. <c! c,!>8 |
        <bf bf,>8 <bf bf,> r <bf bf,> |
        <c c,>4 <d d,> |
    }
%%% 73-79
    \alternative {
        { r16 g,,[ bf d] g8 r | }
        { <g g,>4 r16 bf, c d | }
    }
    ef4( g8-.) g-. |
    bf-. bf-. ef4-> |
    ef16( d ef d bf4) |
    ef16( d ef d bf4) |
    <ef g bf>8 <ef g bf> <ef g bf> <ef g bf> |
%%% 80-82
    <ef g bf> <ef g bf> <ef g bf> <ef g bf> |
    <e g bf> <e g bf> <e g bf> <e g bf> |
    <fs a! d> <fs a d> <fs a d> <fs a d> |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% DYNAMICS PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
dynB =  {
%%% 25-27
    s8_\ff s s s | s2*2 |
    \myBreak
%%% 28-33
    s2*4 | s8_\deprecateddim s s s | s_\p s s s |
    \myBreak
%%% 34-40
    s2*7 |
    \myBreak
%%% 41-47
    s2*4 | s8 s s-\deprecatedcresc s | s2*2 |
    \myBreak
%%% 48-54
    s2 | s8_\f s s s | s2*5 |
    \myBreak
%%% 55-60
    s2*2 |
    \repeat volta 2 {
        s8_\f s s s | s2*3 |
        \myBreak
%%% 61-66
        s2*3 |
    }
    \alternative { {s2} {s2} }
    \repeat volta 2 {
        s8_\f s s s |
        \myBreak
%%% 67-72
        s2*6 |
        \myBreak
    }
%%% 73-79
    \alternative { {s2} {s2} }
    s8_\p s s s | s2*4 |
    \myBreak
%%% 80-82
    s2 | s8_\deprecatedcresc s s s | s2 |
%%% END
}


%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% PART C : BARS 83-128  1'19-1'39
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\version "2.18.2"

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% RIGHT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
rhC =  \relative b' {
    \key g \major
%%% 83-86
    b4( d8-.) d-. |
    g-. g-. b4->( |
    \setBeatStructureQuarter
    d16 c d c a8-.) r |
    d16( c d c a8-.) r |
%%% 87-93
    \acciaccatura as,8 b4 \acciaccatura cs8 d8 d |
    \acciaccatura fs g g \acciaccatura as b4 |
    d16( c! d c a!8-.) a16( b |
    g4-.) r |
    b16 a g fs e fs g a |
    b8-. b-. e4-> |
    e16( ds e ds b8-.) r |
%%% 94-100
    e16( ds e ds b8-.) r |
    b16 a g fs e fs g a |
    b8-. b-. e4-> |
    << { cs2 | }
       { s4..^\startTrillSpan \afterGrace s16 { b16\stopTrillSpan [ cs ] } } >>
    d4 d, |
    as16 b as b cs d cs d |
    fs g fs g as b as b |
%%% 101-107
    d16 cs c b a!8 r |
    d16 cs c b a8 r |
    as,16( b) b,8-. cs'16( d) d,8-. |
    fs'16( g) g,8-. as'16( b) b,8-. |
    d'16 cs c b a! b c a |
    g4 r |
    \repeat volta 2 {
        \key e \major
        <e gs b e>4 <b e gs b> |
%%% 108-116
        <gs b e gs> \voiceOne r8  e'8( |
        \setBeatStructureHalf
        <b ds>-.) <b e>-. <b fs'>-. <b gs'>-. |
        \oneVoice <b a'> <b b'> <cs cs'> <ds ds'> |
        <e gs b e>4 <b e gs b> |
        <gs b e gs> r8 <gs b>( |
        <fs b>-.) <gs b>-. <fs b>-. <e as>-. |
    }
    \alternative {
        { <ds b'>4 r4 }
        { <ds b'>4 r8 } % partial
    }
    \repeat volta 2 {
        \partialA b'8 |
        <b a'!>8 <b gs'> <b fs'> <b e> |
%%% 117-124
        <b ds>8 <b cs> b <b a> |
        <b gs> <b fs> <b e,> <b ds,> |
        <b e,> <b ds,> <b e,> <b gs> |
        <b a'>8 <b gs'> <b fs'> <b e> |
        <b ds>8 <b cs> b <b a> |
        <b gs> <a fs> <gs e> <fs ds> |
        e4 r8 % partial
    }
    \partialA b'8 |
    <b e gs b>4 <gs b e gs> |
%%% 125-128
    <e gs b e> r8 <e gs>( |
    <e a>8-.) <e gs>-. <e a>-. <e b'>-. |
    <e c'>-. <e b'>-. <e c'>-. <d fs>-. |
    <d g>-. <d fs>-. <d g>-. <d a'>-. |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% LEFT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
lhC =  \relative g {
    \clef bass
    \key g \major
%%% 83-86
    <g b d>8 <g b d> <g b d> <g b d> | <g b d> <g b d> <g b d> <g b d> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
%%% 87-93
    <g b d> <g b d> <g b d> <g b d> | <g b d> <g b d> <g b d> <g b d> |
    <g c d fs>8 <g c d fs> <g c d fs> <g c d fs> |
    <g b d g> <g b> <g b> <g b> |
    <e g b> <e g b> <e g b> <e g b> | <e g b> <e g b> <e g b> <e g b> |
    <b fs' a b> <b fs' a b> <b fs' a b> <b fs' a b> |
%%% 94-100
    <b fs' a b> <b fs' a b> <b fs' a b> <b fs' a b> |
    <e g b> <e g b> <e g b> <e g b> |
    <e g b>8 <e g b> <e g b> <e g b> |
    <a, e' g a> <a e' g a> <a e' g a> <a e' g a> |
    <d fs a> <d fs a> <d fs a> <d fs a> |
    <g, b d g> <g b d g> <g b d g> <g b d g> |
    <g b d g> <g b d g> <g b d g> <g b d g> |
%%% 101-107
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d g> <g b d g> <g b d g> <g b d g> |
    <g b d g>8 <g b d g> <g b d g> <g b d g> |
    <g c d fs> <g c d fs> <g c d fs> <g c d fs> |
    <g b d g>4 g |
    \repeat volta 2 {
        \key e \major
        r8 e( gs b |
%%% 108-116
        e8 [ gs b) ] \csrh\voiceTwo\clef treble <e gs>( |
        <fs a>-.) <e gs>-. <ds fs>-. <cs e>-. |
        \cslh\oneVoice\clef bass <b ds>8 <a cs> <gs b> <fs a> |
        r8 e,( gs b |
        e gs b) e( |
        ds-.) e-. ds-. <cs fs,>-. |
    }
    \alternative {
        { <b b,>8 fs b, r}
        { <b' b,>8 [ fs b, ] } % partial
    }
    \repeat volta 2 {
        \partialA r8 |
        r8 \clef treble b'' a gs |
%%% 117-124
        fs8 e ds b |
        \clef bass e a, gs fs |
        gs a gs e |
        b r \clef treble a'' gs |
        fs e ds b |
        \clef bass e a, b b, |
        e [ b e, ] % partial
    }
    \partialA r8 |
    r8 e( gs b |
    e gs b) d( |
    c-.) d-. c-. gs-. |
    a-. gs-. a-. c-. |
    b-. c-. b-. fs-. |
%%% 125-128
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% DYNAMICS PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
dynC =  {
%%% 83-86
    s2_\p | s2*3 |
    \myBreak
%%% 87-93
    s2*7 |
    \myBreak
%%% 94-100
    s2 | s8 s^\deprecatedcresc s s | s2*3 | s2_\f | s2 |
    \myBreak
%%% 101-107
    s2*6 |
    \repeat volta 2 {
        s2_\f |
    \myBreak
%%% 108-116
        s2*6 |
    }
    \alternative  {
        {s2}{s4.}
    }
    \repeat volta 2 {
        \partialA s8_\p |
        \set Score.currentBarNumber = #116
        s2 |
        \myBreak
%%% 117-124
        s2*3 | s2_\fp | s2*2 | s8 s s
    }
    \partialA s8_\f |
    \set Score.currentBarNumber = #124
    s2 |
    \myBreak
%%% 125-128
    s8 s s s_\p | s2 | s2_\deprecatedcresc | s2 |
%%% END
}


%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% PART D : BARS 129-216  1'39-3'24
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\version "2.18.2"

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% RIGHT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
rhD =  \relative b' {
    \key g \major
%%% 129-130
    \setBeatStructureQuarter
    b4 d8 d | g g b4 |
%%% 131-136
    d16 c d c a8 r |
    d16 c d c a8 r |
    b,4 d8 d |
    g g b4 |
    d16 c d c a8 a16 b |
    g4 r |
%%% 137-142
    b16 a g fs e fs g a |
    b8 b e4 |
    e16 ds e ds b8 r |
    e16 ds e ds b8 r |
    b16 a g fs e fs g a |
    b8 b e4 |
%%% 143-148
    << { cs2 | }
       { s4..^\startTrillSpan \afterGrace s16 { b16\stopTrillSpan [ cs ] } } >>
    d4 d, |
    b4 d8 d |
    g g b4 |
    d16 c! d c a8 r |
    d16 c d c a8 r |
%%% 149-154
    b,4 d8 d |
    g g b4 |
    d16 c d c a8 a16 b |
    g4 r8 g, |
    d'16 c d c a4 |
    c16 b c b g4
%%% 155-160
    b16 a b a fs4 |
    a16 g a g d'4 |
    d16 c d c a4 |
    c16 bf c bf g4 |
    g'16 cs, g' cs, g4 |
    g'16 cs, g' cs, g4 |
%%% 161-166
    fs'16 d fs d a4 |
    fs'16 d fs d a4 |
    g'16 df g df g,4 |
    g'16 df g df g,4 |
    c!4 ef8 ef |
    af af c4 |
%%% 167-172
    ef16 df ef df bf4 |
    ef16 df ef df bf4 |
    c,4 ef8 ef |
    af af c4 |
    ef16 df ef df bf8 bf16 c |
    af8 r r4 |
%%% 173-179
    \setBeatStructureHalf
    <af, c>8 <af c> <af c> <af c> |
    <af c> <af c> <af c> <af c> |
    <bf c> <bf c> <bf c> <bf c> |
    <bf c> <bf c> <bf c> <bf c> |
    <af c> <af c> <af c> <af c> |
    <af c> <af c> <af c> <af c> |
    <af bf> <af bf> <af bf> <af bf> |
%%% 180-185
    <g bf>8 <g bf> <g bf> <g bf> |
    c4 ef8 ef |
    af af c4 |
    ef16 df ef df bf4 |
    ef16 df ef df bf4 |
    \setBeatStructureQuarter
    r16 c af ef c af' ef c |
%%% 186-191
    af16 c af ef c af' ef c |
    r g' c e! g c, e g |
    c e,! g c e! g, c e |
    r f c af f c' af f |
    c e! c af f c' af f |
    r c ef af c ef, af c |
%%% 192-196
    ef16 af, c ef af c, ef af |
    <df, df,>4 <f f,>8 <f f,> |
    <af af,> <af af,> <df df,>4 |
    <ef ef,> <c, ef a! c>8 <c ef a c> |
    <a c ef a> <a c ef a> <ef ef'!>4 |
%%% 197-201
    df'4 f8 f |
    bf bf df4 |
    cf af8 af |
    f f cf4 |
    bf df8 df |
%%% 202-206
    gf8 gf bf4 |
    df bf8 bf |
    g! g e!4 |
    ef' c8 c |
    a![ a f f] |
%%% 207-211
    ef16 a,, bf c d ef f g |
    a bf c d ef f g a |
    bf c d ef f ef d c |
    bf a g f ef d c bf |
    a g f ef \posBeamA d^[ c \cslh\voiceOne\clef bass bf a] |
%%% 212-216
    g f ef d c bf a g |
    f g a bf c d ef f |
    g a bf c \csrh\oneVoice\clef treble d ef f g |
    a bf c d ef f g f |
    ef d c bf a af g gf |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% LEFT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
lhD =  \relative g, {
    \key g \major
%%% 129-130
    \setBeatStructureQuarter
    g16 b' d, b' g b d, b' |
    g, b' d, b' g b d, b' |
%%% 131-136
    g,16 c' d, c' fs, c' d, c' |
    g, c' d, c' fs, c' d, c' |
    g, b' d, b' g b d, b' |
    g, b' d, b' g b d, b' |
    g, c' d, c' fs, c' d, c' |
    g, b' d, b' g,8 r |
%%% 137-142
    e'16 e' b e fs, e' b e |
    g, e' b e e, e' b e |
    b, b' a b ds, b' a b |
    fs b a b ds, b' a b |
    e, e' b e fs, e' b e |
    g, e' b e e, e' b e |
%%% 143-148
    a,,16 a' e a g a e a |
    d, e fs g a b c! a |
    g, b' d, b' g b d, b' |
    g, b' d, b' g b d, b' |
    g, c' d, c' fs, c' d, c' |
    g, c' d, c' fs, c' d, c' |
%%% 149-154
    g,16 b' d, b' g b d, b' |
    g, b' d, b' g b d, b' |
    g, c' d, c' fs, c' d, c' |
    g, b' d, b' g,8 r |
    fs'4 cs'16 d cs d |
    g,4 cs16 d cs d |
%%% 155-160
    a4 cs16 d cs d |
    b4 cs16 d cs d |
    fs,4 ef'16 d ef d |
    g,4 ef'16 d ef d |
    e,!4 g16 bf g bf |
    ef,4 g16 bf g bf |
%%% 161-166
    d,4 a'16 d a d |
    d,4 a'16 d a d |
    ef,4 g16 bf g bf |
    ef,4 g16 bf g bf |
    \setBeatStructureHalf
    <af c>8 <af c ef> <af c ef> <af c ef> |
    <af c ef> <af c ef> <af c ef> <af c ef> |
%%% 167-172
    <af df ef g>8 <af df ef g> <af df ef g> <af df ef g> |
    <af df ef g> <af df ef g> <af df ef g> <af df ef g> |
    <af c ef> <af c ef> <af c ef> <af c ef> |
    <af c ef> <af c ef> <af c ef> <af c ef> |
    <af df ef g> <af df ef g> <af df ef g> <af df ef g> |
    <af c ef af>8 g-. [  af-. bf-. ] |
%%% 173-179
    \setBeatStructureQuarter
    c16 bf af g f g af bf |
    c8-. c-. f4-> |
    f16 e! f e c4 |
    f16 e f e c4 |
    c16 bf af g f g af bf |
    c8-. c-. f4-> |
    << { d!2 | }
       { s4..^\startTrillSpan^\markup{\tiny\flat} \afterGrace s16 { c16\stopTrillSpan [ d ] } } >>
%%% 180-185
    ef4 r |
    \setBeatStructureHalf
    <af, c ef>8 <af c ef> <af c ef> <af c ef> |
    <af c ef> <af c ef> <af c ef> <af c ef> |
    <g bf df ef> <g bf df ef> <g bf df ef> <g bf df ef> |
    <g bf df ef> <g bf df ef> <g bf df ef> <g bf df ef> |
    af,4 c8 c |
%%% 186-191
    ef8 ef af4 |
    bf g8 g |
    e! e c4 |
    af c8 c |
    f f af4 |
    gf ef8 ef |
%%% 192-196
    c8 c gf4 |
    \setBeatStructureQuarter
    r16 f' df af f df' af f |
    df f df af f af df f |
    f, a! c f a, c f a! |
    c, f a c f, a c f |
%%% 197-201
    bf,16 f' df bf f df' bf f |
    df bf' f df bf df f bf |
    df, f af df f, af df f |
    af, df f af df, f af df |
    gf, df' bf gf df bf' gf df |
%%% 202-206
    bf16 gf' df bf gf bf df gf |
    e,! g! bf df g, bf df e! |
    g, bf df e! g, bf df e |
    r f, a! c f, a c f |
    f, a c ef f, a c ef |
%%% 207-211
    f,4 r |
    R2*3 |
    \voiceTwo R2 |
%%% 212-216
    R2*3 |
    \oneVoice R2*2 |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% DYNAMICS PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
dynD =  {
%%% 129-130
    s2_\f | s2 |
    \myBreak
%%% 131-136
    s2*6 |
    \myBreak
%%% 137-142
    s2*6
    \myBreak
%%% 143-148
    s2*6
    \myBreak
%%% 149-154
    s2*3 | s4. s8_\p | s2*2 |
    \myBreak
%%% 155-160
    s2*2 | s4. s8_\deprecatedcresc | s2*3 |
    \myBreak
%%% 161-166
    s4 s^\deprecateddim | s2*3 | s2^\pp | s2 |
    \myBreak
%%% 167-172
    s2*5 | s8 \posHairpinA s\< s s%\! |
    \myBreak
%%% 173-179
    s2-\mf\! |
    s2*6 |
    \myBreak
%%% 180-185
    s2 | s2_\deprecatedcresc | s2*3 | s2_\f |
    \myBreak
%%% 186-191
    s2*6 |
    \myBreak
%%% 192-196
    s2*5 |
    \myBreak
%%% 197-201
    s2*4 | s2^\ff |
    \myBreak
%%% 202-206
    s2 | s2-\sf | s2 | s2-\sf | s2 |
    \myBreak
%%% 207-211
    s2_\sf | s2*2 | s4 s_\deprecateddim | s2 |
    \myBreak
%%% 212-216
    s2*4 | s2_\deprecateddim |
    \myBreak
}


%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% PART E : BARS 217-338  3'24-5'05
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\version "2.18.2"

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% RIGHT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
rhE =  \relative e' {
%%% 217-224
    e!8( f bf4 |
    cs8 d f4 |
    f8 ef c4 |
    f8 ef c4) |
    cs,8( d f4 |
    a8 bf d4 |
    f8 ef <c ef,>4 |
    <bf d,>4) r |
%%% 225-232
    <cs cs,>8( <d d,>) <g g,>4-> |
    <cs, cs,>8( <d d,>) <g g,>4-> |
    <g g,>8( <fs! fs,!>) <d d,>4-> |
    <g g,>8( <fs! fs,!>) <d d,>4-> |
    <cs cs,>8( <d d,>) <g g,>4 |
    <cs, cs,>8( <d d,>) <g g,>4 |
    <f f,>8( <ef ef,>) r4 |
    <g g,>8( <f f,>) r4 |
%%% 233-240
    <cs cs,>8( <d d,> <f f,>4 |
    <a a,>8 <bf bf,> <d d,>4) |
    <f f,>8( <ef ef,> <c c,>4 |
    <f f,>8 <ef ef,> <c c,>4) |
    <cs, cs,>8( <d d,> <f f,>4 |
    <a a,>8 <bf bf,> <d d,>4) |
    <<
        { f,8 ef c4 |
          f8 d bf4 } \\
        { f2 |
          f2 | }
    >>
%%% 241-248
    << { g'8 f d4 |
         g8 ef d4 | } \\ { g,2 | g2 | } >>
    c'8 fs,! c4 |
    c'8 g c,4 |
    c'8 a c,4 |
    c'8 a c,4 |
    r16 c' e d c b a g |
    fs e d c b a g fs |
%%% 249-254
    e16 d c b \cslh\clef bass\voiceOne a g fs e |
    d c b a g fs e d |
    cs d e fs g a b c! |
    \tuplet 3/2 {
        d8_. ds_. e_. f_. fs_. g_. |
        gs a as b c cs |
        \csrh\clef treble\oneVoice
        d e fs g a as |
    }
%%% 255-262
    as8( b <d b d,>4 |
    fs8 g <b d, b>4) |
    d8( c <a d,>4 |
    d8 c <a d,>4) |
    as,8( b <d b d,>4 |
    fs8 g <b d, b>4 |
    d8 c <a d,>4 |
    <g d>) r |
%%% 263-270
    <as as,>8( <b b,> <e e,>4-> |
    <as, as,>8 <b b,> <e e,>4->) |
    <e e,>8( <ds ds,> <b b,>4) |
    <e e,>8( <ds ds,> <b b,>4) |
    <as as,>8( <b b,> <e e,>4 |
    <as, as,>8 <b b,> <e e,>4) |
    <d! d,!>8 <cs cs,> r4 |
    <e e,>8 <d d,> r4 |
%%% 271-276
    \setBeatStructureHalf
    as,8( b) cs( d) |
    fs( g) as( b) |
    d16( c d c a!4->) |
    d16( c d c a4->) |
    as,8( b) cs( d) |
    fs( g) as( b) |
%%% 277-282
    \setBeatStructureQuarter
    d16 c d c a!8 a16 b |
    g4 r8 d |
    d'16 c d c a4 |
    c16 b c b g4 |
    b16 a b a fs4 |
    a16 g a g e4 |
%%% 283-288
    g16 f g f d!4 |
    f16 e f e c4 |
    e16 d e d b4 |
    d16 c d c a4 |
    c16 b a g b a g fs |
    a g fs e g fs e d |
%%% 289-294
    fs16 e d c e d c b |
    d c b a c b a g |
    \cslh\voiceOne\clef bass ds ds' fs, ds' c ds ds, ds' |
    e, e' g, e' cs e e, e' |
    r16 b cs ds \csrh\oneVoice\clef treble e fs gs as |
    b cs ds e fs gs as b |
%%% 295-299
    gs,,16 gs' b, gs' f gs gs, gs' |
    a, a' c,! a' fs! a a, a' |
    r16 e fs gs a b cs ds |
    e fs gs a b cs ds e |
    cs,, cs' e, cs' bf cs cs, cs' |
%%% 300-305
    d,16 d' f, d' b! d d, d' |
    d, d' f, d' b d d, d' |
    ef, ef' g, ef' c ef ef, ef' |
    c, c' ef, c' a c c, c' |
    c, c' ef, c' a c c, c' |
    c, c' ef, c' a c c, c' |
%%% 306-310
    df,16 df' f, df' bf df df, df' |
    bf, bf' df, bf' g bf bf, bf' |
    bf, bf' df, bf' g bf bf, bf' |
    r16 bf, c df ef f g af |
    bf c df ef f g af bf |
%%% 311-315
    c4 af8 af |
    ef ef c4 |
    bf,16 c e! bf' c, e bf' c |
    e,! bf' c e! bf c e bf' |
    af4 f8 f |
%%% 316-320
    c8 c af4 |
    g,16 c ef g c, ef g c |
    ef, g c ef g, c ef g |
    r16 c a fs! c fs c a! |
    fs! c' a fs c a' fs c
%%% 321-325
    r16 bf'' g d bf g' d bf |
    g bf g d bf g' d bf |
    r16 g'' e! cs g e' cs g |
    e! g e cs g e' cs g |
    r16 a'' fs! d a fs' d a |
%%% 326-330
    fs!16 d' a fs d a' fs d |
    r16 c''! a fs c fs c a |
    fs c' a fs c a' fs c |
    r16 c'' g ef c ef c g |
    ef c' g ef c g' ef c |
%%% 331-335
    r16 c'' g e! c e c g |
    e! g e c g e' c g |
    r c'' a f c f c a |
    f c' a f c a' f c |
    r c'' b! a g fs! e d |
%%% 336-338
    c16 b a g fs e d c |
    \cslh\voiceOne\clef bass
    b a g fs e d c b |
    R2 |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% LEFT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
lhE =  \relative e {
%%% 217-224
    <<
        {
            r4 e!8( f |
            bf4 e,8 f |
            a4 e!8 f |
            a4 e!8 f) |
            r4 cs8( d |
            f4 e!8 f) |
            r4 gs8( a) |
            r4 a8( bf) |
        } \\ {
            bf,2 |
            bf |
            bf |
            bf |
            bf |
            bf |
            bf |
            bf |
        }
    >>
%%% 225-232
    r4 <fs'! a>8( <g bf>) |
    r4 <fs! a>8( <g bf>) |
    r4 <gs b!>8( <a c>) |
    r4 <gs b!>8( <a c>) |
    r4 <fs! a>8( <g bf>) |
    r4 <fs! a>8( <g bf>) |
    r4 <fs! a>8( <g bf>) |
    r4 <gs b!>8( <a c>) |
%%% 233-240
    <<
        {
            r4 cs,8( d |
            f4 a8 bf) |
            r4 gs8( a) |
            r4 gs8( a) |
            r4 cs,8( d |
            f4 a8 bf) |
            r4 d8 ef |
            r4 cs8 d |
        } \\ {
            bf,2 |
            bf |
            bf |
            bf |
            bf |
            bf |
            a' |
            bf |
        }
    >>
%%% 241-248
    <<
        { r4 e!8 f |
          r4 d8 ef |
          r4 b!8 c |
          r4 b8 c |
          r4 b8 c |
          r4 b8 c | } \\
        { b!2 | c | a | g | fs! | e! | }
    >>
    <d fs a d>4 r |
    R2 |
%%% 249-254
    \voiceTwo
    R2 |
    s2*2 |
    R2*2 |
    \oneVoice
    R2 |
%%% 255-262
    r4 fs8( g |
    d4 fs8 g) |
    <<
        { r4 c8 d |
          r4 c8 d |
          b4 s4 |
          s2 |
          r4 c8 d |
          b8 } \\
        { d,4( fs |
          d fs) |
          g( fs8 g |
          d4 fs8 g |
          d4 fs |
          g8) }
    >> d8-.[ b-. g-.] |
%%% 263-270
    r4 \clef treble <ds'' fs>8( <e g>) |
    r4 <ds fs>8( <e g>) |
    r4 <es gs>8( <fs a>) |
    r4 <es gs>8( <fs a>) |
    r4 <ds fs>8( <e! g!>) |
    r4 <ds fs>8( <e g>) |
    r4 <ds fs>8( <e g>) |
    r4 <es gs>8( <fs a>) |
%%% 271-276
    \clef bass
    g,!16 d' b g d b' g d |
    b g' d b g d' b g |
    fs a d, fs a d fs a |
    fs a d, fs a d c a |
    g d' b g d b' g d |
    b g' d b g d' b g |
%%% 277-282
    d16_[ d' fs a] d, c' fs, c' |
    g b d b g8 r |
    \clef treble
    r4 g''16 fs g fs |
    r4 ds16 e ds e |
    r4 e16 ds e ds |
    r4 b16 c b c |
%%% 283-288
    r4 c16 b c b |
    gs4 b16 a b a |
    fs!4 a16 g! a g |
    e4 g16 fs g fs |
    \clef bass
    \setBeatStructureHalf
    ds8 e cs d |
    b c! a b |
%%% 289-294
    g8 a fs g |
    e fs ds e |
    \voiceTwo <c a>2 |
    <cs as>
    b4 \oneVoice r4 |
    R2 |
%%% 295-299
    <d f>2 |
    <ds fs!> |
    <e gs>4 r |
    R2 |
    <g! bf>2 |
%%% 300-305
    <gs b!>2 ~ |
    <gs b> |
    <c c,> |
    <a f> |
    <a gf> |
    <a f> |
%%% 306-310
    <bf bf,>2 |
    <g ef> |
    <g ff> |
    <g ef>4 r |
    R2 |
%%% 311-315
    \setBeatStructureQuarter
    af,,16 c ef af c, ef af c |
    ef, af c ef af, c ef af |
    g4 e!8 e |
    c c g4 |
    f,16 af c f af, c f af |
%%% 316-320
    c,16 f af c f, af c f |
    ef4 c8 c |
    g g ef4 |
    d fs!8 fs |
    a! a d4 |
%%% 321-325
    d,4 g8 g |
    bf bf d4 |
    d,4 g8 g |
    bf bf d4 |
    d,4 r |
%%% 326-330
    R2 |
    d4 fs!8 fs |
    a a d4 |
    ef, g8 g |
    c c ef4 |
%%% 331-335
    e,!4 g8 g |
    c c e!4 |
    f, a8 a |
    c c f4 |
    <fs,! a c d>4 r4 |
%%% 336-338
    R2 |
    \voiceTwo R2 |
    a16 g fs e d cs d cs |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% DYNAMICS PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
dynE =  {
%%% 217-224
    s2_\markup{\dynamic p \italic dolce} | s2*7 |
    \myBreak
%%% 225-232
    s2*8 |
    \myBreak
%%% 233-240
    s2_\deprecatedcresc | s2*7 |
    \myBreak
%%% 241-248
    s2*2 | s2_\deprecatedcresc | s2*3 | s2_\f | s2 |
    \myBreak
%%% 249-254
    s2*5 | s2_\deprecateddim |
    \myBreak
%%% 255-262
    s2_\markup{\italic dolce} | s2*7 |
    \myBreak
%%% 263-270
    s2*6 | s2^\deprecateddim | s2 |
    \myBreak
%%% 271-276
    s2_\f | s2*5 |
    \myBreak
%%% 277-282
    s2 | s4. s8_\pp | s2^\markup{\italic leggiermente} | s2*3 |
    \myBreak
%%% 283-288
    s2*4 | s4 s4_\deprecatedcresc | s2 |
    \myBreak
%%% 289-294
    s2*2 | s2^\f | s2^\sf | s2*2 |
    \myBreak
%%% 295-299
    s2_\sf | s2_\sf | s2*2 | s2_\sf |
    \myBreak
%%% 300-305
    s2_\sf | s2 | s2_\sf | s2_\sf | s2_\sf | s2_\sf |
    \myBreak
%%% 306-310
    s2_\sf | s2_\sf | s2_\sf | s2\< | s16 s s s s s s s\! |
    \myBreak
%%% 311-315
    s2_\ff | s2*4 |
    \myBreak
%%% 316-320
    s2*5 |
    \myBreak
%%% 321-325
    s2*5 |
    \myBreak
%%% 326-330
    s2*5 |
    \myBreak
%%% 331-335
    s2*5
    \myBreak
%%% 336-338
    s2*3 % partial line NO BREAK
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% PART F : BARS 339-???  5'05-?'??
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\version "2.18.2"

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% RIGHT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
rhF =  \relative d {
%%% 339-343
    \cslh\voiceOne\clef bass
    R2 |
    d4 fs8 fs |
    a4 r |
    fs a8 a |
    c4 r |
%%% 344-354
    \csrh\oneVoice\clef treble
    a4 c8 c |
    <c ef>4 \cslh\voiceOne\clef bass <a fs> |
    \csrh\oneVoice\clef treble <c ef> \cslh\voiceOne\clef bass <a fs> |
    \csrh\oneVoice\clef treble <c e!> g |
    <b f'> g |
    <d' f> <b gs> |
    <d f> <b gs> |
    <d fs!> a |
    <cs g'> a |
    <e' g> <cs as> |
    <e g> <cs as> |
%%% 355-364
    <e gs>4 b |
    <ds a'> b |
    <e b'> b |
    <ds a'> b |
    <e gs> b |
    <ef a!> cf |
    <ef bf'> bf |
    <d af'> bf |
    <ef g> bf |
    <g' c> c, |
%%% 365-373
    <g' d'>4 d |
    <fs! c'> c |
    <g' bf> d |
    <g c> c, |
    <g' d'> c, |
    <fs d'> c |
    <b! d g b!>8 r d' r |
    g r b r |
    << { c16 d c b a b a g } \\
       { <d fs>8 r <d fs> r } >>
%%% 374-382
    << { fs16 g fs e d e d c } \\
       { <c d>8 r a r } >>
    <b g d b>8 r <d b g d> r |
    <g d b g> r <b g d b> r |
    << { c16 d c b a b c a } \\
       { <fs d>8 r <fs d> r } >>
    <g d b g>8 r <g, b, d> r |
    <b e g b> r <e b g e> r |
    <b e g b> r <e g b e> r |
    << { ds'16 e ds c! b8 r |
         ds16 e ds c! b8 r | } \\
       { <a fs>8 r <a fs> r |
         <a fs> r <a fs> r | } >>
%%% 383-389
    <b g e b>8 r <e, b g e> r |
    <b' g e b> r <e b g e> r |
    << { cs16 d cs b a g fs e } \\
       { <e g>8 r r4 } >>
    d16( e d cs d8) r |
    <b b,>4 <d d,>8 <d d,> |
    <g g,> <g g,> <b b,>4 |
    d16 c d c a8 r |
%%% 390-395
    d16 c d c a8 r |
    <b, b,>4 <d d,>8 <d d,> |
    <g g,> <g g,> <b b,>4 |
    d16 c d c a8 a16 b |
    g4 g,16 a b c |
    d c b a g a b c |
%%% 396-401
    d8 d g4 |
    g fs8 r |
    r f[ f f] |
    e16 d c b a b c d |
    e8 e a4 |
    a g8 r |
%%% 402-410
    r g[ g g] |
    fs!16 e ds cs b cs ds e |
    fs8 fs b4 |
    << { gs8 gs e'4 |} \\
       { e,2 | } >>
    e8 e a4 |
    << { fs8 fs d'4 | } \\
       { d,2 | } >>
    d8 d g4 |
    << { e8 e c'4 | d,8 d b'4 | } \\
       { c,2 | b | } >>
%%% 411-418
    << { c8 c a'4 | cs,8 cs a'4 | } \\
       { a,2 | a | } >>
    <b d b'>8^[ d, g g] |
    b b d4 |
    d16( c! d c a8) r |
    d16 c d c a8 r |
    g4 b8 b |
    d [ d ] g [ g ] |
%%% 419-424
    g16 fs g fs d4 |
    g16 fs g fs d4 |
    d <d g>8 <d g> |
    <g b> <g b> <b d>4 |
    d16 c d c << { <a fs>4 } \\ { ef16 d ef d } >> |
    << { d'16 c d c <a fs>4 | } \\
       { r4 ef16 d ef d | } >>
%%% 425-429
    << { <g b>4 } \\ { e!16 d e d } >> r4 |
    << { <a' c>4 } \\ { ef16 d ef d } >> r4 |
    << { <g, b>4 } \\ { e!16 d e d } >> r4 |
    << { <a' c>4 } \\ { ef16 d ef d } >> r4 |
    \clef bass
    << { <g, b>4 } \\ { e!16 d e d } >> r4 |
%%% 430-434
    << { <a' c>4 } \\ { ef16 d ef d } >> r4 |
    << { <g b>4 } \\ { e!16 d e d } >> r4 |
    << { <a' c>4 } \\ { ef16 d ef d } >> r4 |
    << { <g b>4 } \\ { e!16 d e d } >> r4 |
    \clef treble
    fs'16 g fs g r4 |
%%% 435-441
    \clef bass
    << { <g, b>4 } \\ { e16 d e d } >> r4 |
    \clef treble
    cs''16 d cs d r4 |
    \clef bass
    << { <g,, b>4 } \\ { e16 d e d } >> r4 |
    \clef treble
    fs''16 g fs g r4 |
    R2 |
    <g d b g>4 r |
    <g, d b g>4 r |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% LEFT HAND PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
lhF =  \relative d, {
%%% 339-343
    \voiceTwo
    d4 fs8 fs |
    a4 r |
    fs a8 a |
    c4 r |
    a c8 c |
%%% 344-354
    \oneVoice
    ef4 r |
    fs,4 <c' ef>8 <c ef> |
    fs,4 <c' ef>8 <c ef> |
    g4 <c e!>8 <c e> |
    g4 <d' f>8 <d f> |
    gs,4 <d' f>8 <d f> |
    gs,4 <d' f>8 <d f> |
    a4 <d fs!>8 <d fs> |
    a4 <e' g>8 <e g> |
    as,4 <e' g>8 <e g> |
    as,4 <e' g>8 <e g> |
%%% 355-364
    b4 <e gs>8 <e gs> |
    b4 <fs' a>8 <fs a> |
    b,4 gs'8 gs |
    b,4 <fs' a>8 <fs a> |
    b,4 <e gs>8 <e gs> |
    cf4 <gf' a!>8 <gf a> |
    bf,4 <ef g!>8 <ef g> |
    bf4 <f' af>8 <f af> |
    ef4 g8 g |
    ef4 g8 g |
%%% 365-373
    d4 <g a!>8 <g a> |
    d4 <fs! a>8 <fs a> |
    g4 bf8 bf |
    ef,4 <g a>8 <g a> |
    d4 <g a>8 <g a> |
    d4 <fs a>8 <fs a> |
    r8 <g, b! d g> r <g b d g> |
    r <g b d g> r <g b d g> |
    r <g c d fs> r <g c d fs> |
%%% 374-382
    r <g c d fs> r <g c d fs> |
    r <g b d g> r <g b d g> |
    r <g b d g> r <g b d g>  |
    r <g c d fs> r <g c d fs> |
    r <g b d g> r <g b d g> |
    r <e' g b e> r <e g b e> |
    r <e g b e> r <e g b e> |
    r <b fs' a b> r <b fs' a b> |
    r <b fs' a b> r <b fs' a b> |
%%% 383-389
    r8 <e, g b e> r <e g b e> |
    r <e g b e> r <e g b e> |
    r <a cs e g> r <a cs e g> |
    r <d fs> r <d fs a d> |
    r16 d' b g d b' g d |
    b g' d b g d' b g |
    d fs a d fs, a d fs |
%%% 390-395
    a,16 d fs a d, fs a c |
    r d b g d b' g d |
    b g' d b g d' b g |
    d fs a d d, fs a d |
    g,4 r |
    R2 |
%%% 396-401
    R2 |
    a'16 g fs e d e fs g |
    a8 a d4 |
    d c8 r |
    r c c c |
    b16 a g fs! e fs g a |
%%% 402-410
    b8 b e4 |
    e4 ds8 r |
    \clef treble
    <ds fs b>2 |
    <d! e b'> |
    <cs g'! a> |
    <c! d a'> |
    <b d g> |
    \clef bass
    <c g c,> |
    <b g d> |
%%% 411-418
    <c g e>2 |
    <cs g ef> |
    <d b g d>8 r r4 |
    R2 |
    d,4 fs8 fs |
    a [ a ] c [ c ] |
    c16 b c b g4 |
    c16 b c b g4 |
%%% 419-424
    \clef treble
    d'4 fs8 fs |
    a [ a ] c [ c ] |
    c16 b c b g4 |
    c16 b c b g4 |
    d4 fs8 fs |
    a a c4 |
%%% 425-429
    << { r4 fs,16 g fs g } \\ { g,2 } >> |
    << { r4 g'16 fs g fs } \\ { g,2 } >> |
    \clef bass
    << { r4 fs16 g fs g } \\ { g,2 } >> |
    << { r4 g'16 fs g fs } \\ { g,2 } >> |
    << { r4 fs16 g fs g } \\ { g,2 } >> |
%%% 430-434
    << { r4 g'16 fs g fs } \\ { g,2 } >> |
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
%%% 435-441
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
    << { r4 fs'16 g fs g } \\ { g,2 } >> |
    g4 r |
    <g' b d g>4 r |
    <g, b d g>4 r |
%%% END
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% DYNAMICS PART
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
dynF =  {
%%% 339-343
    s2_\markup{\dynamic f \italic "ben marcato"} | s2*4 |
    \myBreak
%%% 344-354
    s2*11
    \myBreak
%%% 355-364
    s2*2 | s2_\deprecateddim | s2*5 | s2_\p | s2 |
    \myBreak
%%% 365-373
    s2*2 | s2^\pp |
    \setCalandoSpanner
    s2\startTextSpan | s2 | s2\stopTextSpan | s2_\f\mark\markup{a tempo} | s2*2 |
    \myBreak
%%% 374-382
    s2*9 |
    \myBreak
%%% 383-389
    s2*7 |
    \myBreak
%%% 390-395
    s2*4 | s4 s_\p | s2 |
    \myBreak
%%% 396-401
    s2*3 | s2^\deprecatedcresc | s2*2 |
    \myBreak
%%% 402-410
    s2*7 | s2_\f | s2 |
    \myBreak
%%% 411-418
    s2*2 | s8 s_\p s4 | s2*5 |
    \myBreak
%%% 419-424
    s2*2 | s2_\deprecatedcresc | s2 | s4 s_\deprecateddim | s2 |
    \myBreak
%%% 425-429
    s4_\p s8 s_\markup{\italic "sempre dimin."} | s2*4 |
    \myBreak
%%% 430-434
    s2*3 | s2_\pp | s2 |
    \myBreak
%%% 435-441
    s2*2 | s8 s_\deprecatedcresc s s | s2 | s_\ff | s2*2 |
}

%#(set-default-paper-size "letter")

\header {
                                % LILYPOND HEADERS
    title = "Rondo A Capriccio"
    subtitle = "'Rage Over A Lost Penny'"
    subsubtitle = "G Major"

    composer = "Ludwig van Beethoven (1770-1827)"
    opus = "Op. 129 (1795)"
    
                                % MUTOPIA HEADERS
    mutopiatitle = "Rondo A Capriccio"
    mutopiacomposer = "BeethovenLv"
    mutopiaopus = "Op. 129"
    mutopiainstrument = "Piano"
    date = "1795"
    source = "Augener's Edition"
    style = "Classical"
    enteredby = "Magnus Lewis-Smith"
    maintainer = "Magnus Lewis-Smith"
    maintainerEmail = "mlewissmith@users.sourceforge.net"
    maintainerWeb = "http://magware.sourceforge.net/"
    lastupdated = "2015/01/03" 
    % 2015/01/03 update to LilyPond v2.18.2 (Javier Ruiz-Alma)

    license = "Public Domain"
 footer = "Mutopia-2015/01/17-498"
 copyright =  \markup { \override #'(baseline-skip . 0 ) \right-column { \sans \bold \with-url #"http://www.MutopiaProject.org" { \abs-fontsize #9  "Mutopia " \concat { \abs-fontsize #12 \with-color #white \char ##x01C0 \abs-fontsize #9 "Project " } } } \override #'(baseline-skip . 0 ) \center-column { \abs-fontsize #11.9 \with-color #grey \bold { \char ##x01C0 \char ##x01C0 } } \override #'(baseline-skip . 0 ) \column { \abs-fontsize #8 \sans \concat { " Typeset using " \with-url #"http://www.lilypond.org" "LilyPond" " by " \maintainer " " \char ##x2014 " " \footer } \concat { \concat { \abs-fontsize #8 \sans{ " Placed in the " \with-url #"http://creativecommons.org/licenses/publicdomain" "public domain" " by the typesetter " \char ##x2014 " free to distribute, modify, and perform" } } \abs-fontsize #13 \with-color #white \char ##x01C0 } } }
 tagline = ##f
}

\paper {
  top-margin = 8\mm %-minimum top-margin: 8mm
  bottom-margin = 9\mm
  line-width = 192\mm
  top-markup-spacing.basic-distance = #6 %-dist. from bottom of top margin to the first markup/title
  markup-system-spacing.basic-distance = #7 %-dist. from header/title to first system
  system-system-spacing.basic-distance = #15
  top-system-spacing.basic-distance = #12 %-dist. from top margin to system in pages with no titles
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% ALL TOGETHER NOW
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%% #(set-global-staff-size 11)	% pocket scores
%% #(set-global-staff-size 13)
%% #(set-global-staff-size 14)
#(set-global-staff-size 16)
%% #(set-global-staff-size 18)	% song books
%% #(set-global-staff-size 20)	% DEFAULT
%% #(set-global-staff-size 23)
%% #(set-global-staff-size 26)
theScore =  {
    \new PianoStaff {
        %% \accidentalStyle piano-cautionary
        % Deleted auto beaming command
        \override Score.RehearsalMark.padding = #2.2
        \override Score.RehearsalMark.self-alignment-X = #-1
        \set PianoStaff.midiInstrument = "bright acoustic"
        \time 2/4
        <<
            \new Staff = "rh" {
                \tupletSpan 4
                \clef treble
                \rhA
                \rhB
                \rhC
                \rhD
                \rhE
                \rhF
            }
            \new Dynamics = "dyn" {
                \dynA \bar "||"
                \dynB \bar "||"
                \dynC \bar "||"
                \dynD
                \dynE
                \dynF \bar "|."
            }
            \new Staff = "lh" {
                \tupletSpan 4
                \clef bass
                \lhA
                \lhB
                \lhC
                \lhD
                \lhE
                \lhF
            }
        >>
    }
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% PAPER OUTPUT
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\score
{
     { \theScore }
    \layout{
        \context { \Staff \RemoveEmptyStaves } % Need to keep the dynamic stave alive, though.
        \context {
            \PianoStaff
            \override StaffGrouper.staff-staff-spacing.minimum-distance = #12
        }
    }
}

%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
%%% MIDI OUTPUT
%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%%
\score
{
     { \applyMusic #unfold-repeats \theScore }
    \midi{
        \tempo 2=72
        %\context { \defMidiDynamics }
        \context {
            \PianoStaff
            \accepts Dynamics
        }
    }
}
