% GENERATED COPY of resume/latex/muratcan_cv.cls. DO NOT EDIT.
% Created by Murat Can Karacabey
% this is inspired by Michael Pollind's Awesome CV 
% Created from scratch as a much simpler alternative to it to actually learn LaTeX.
% Might be interpreted as an easier-to-edit or easier-to-understand-what-is-going-on version of it.

\newif\ifmiscellaneous
\newif\iflinkedin
\newif\ifgithub
% The generated document sets header visibility from content/profile.yaml.

\author{Murat Can Karacabey}
\RequirePackage[dvipsnames]{xcolor} % moved here I guess article class causes option clash with xcolor if used after loading the class
\LoadClass[11pt]{article}
\NeedsTeXFormat{LaTeX2e}
\ProvidesClass{muratcan_cv}[2020/04/15 Muratcan CV Class]
\RequirePackage[sfdefault]{noto}
\RequirePackage{etoolbox}
\RequirePackage{pgffor}
\RequirePackage{titlesec}
\RequirePackage{tikz}
\RequirePackage{fontspec}
\RequirePackage[left=0.5in,top=0.3in,right=0.5in,bottom=0.1in]{geometry} % DOCUMENT MARGINS 
\RequirePackage{hyperref}
\RequirePackage{fontawesome5}
\RequirePackage{mfirstuc}
\RequirePackage{ifthen}
\RequirePackage{lipsum}
\RequirePackage{array}
% Wrap between words, including keeping hyphenated compounds together.
\hyphenpenalty=10000
\exhyphenpenalty=10000
\emergencystretch=3em
\pagestyle{empty}

\usepackage{comment}

%Setup
\newcommand*{\setname}[2]{\def\@firstname{#1}\def\@lastname{#2}}
\newcommand*{\setaddress}[1]{\def\@address{#1}}
\newcommand*{\setmobile}[1]{\def\@mobile{#1}}
\newcommand*{\setheadline}[1]{\def\@headline{#1}}
\newcommand*{\setportfolio}[2]{\def\@portfolio{#1}\def\@portfoliotext{#2}}
\newcommand*{\setmail}[1]{\def\@mail{#1}}
\newcommand*{\setmiscellaneous}[1]{\def\@miscellaneous{#1}}
\newcommand*{\setthemecolor}[1]{\def\@themecolor{#1}}
\newcommand*{\setlinkedinaccount}[1]{\def\@linkedinaccount{#1}}
\newcommand*{\setgithubaccount}[1]{\def\@githubaccount{#1}}
\newcommand*{\setlinkedinlabel}[1]{\def\@linkedinlabel{#1}}
\newcommand*{\setgithublabel}[1]{\def\@githublabel{#1}}

\hypersetup{
    colorlinks=true,
    urlcolor=NavyBlue, % URL COLOR!
}

% Header
\newcommand\headerview{
\hfill
\begin{minipage}{0.96\linewidth}
    \centering \name\ifdefined\@headline\quad{\large\@headline}\fi \\[0.1cm]
    \contact % address \ mobile \\ mail
\end{minipage}
\hfill
}
    
\newcommand{\linkedinview}{\href{\@linkedinaccount}{\faLinkedin\ \footnotesize \@linkedinlabel}}
\newcommand{\githubview}{\href{\@githubaccount}{\faGithubSquare\ \footnotesize \@githublabel}}

\newcommand{\name}{%
    {\LARGE \color{\@themecolor} \@firstname \ \textsc{\@lastname}}
}

\newcommand{\contact}{%
    {\small \@mail \cpshalf \@mobile \cpshalf \@address\ifmiscellaneous \cpshalf \@miscellaneous\fi
    \ifdefined\@portfolio\\{\footnotesize\href{\@portfolio}{\@portfoliotext}}\fi
    \iflinkedin
        \ifdefined\@portfolio\cpshalf\else\\\fi\linkedinview\ifgithub\cpshalf\githubview\fi
    \else
        \ifgithub\\\githubview\fi
    \fi
    }
}

% Helper commands
\newcommand\ruleafter[1]{#1~{\color{black!60!\@themecolor}\hrulefill}} % a trick to put the line with <before> parameter in \titleformat

%colorful pipe separator
\newcommand{\cps}{{\color{\@themecolor} \quad\textbar\quad}}
\newcommand{\cpshalf}{{\color{\@themecolor} \textbar\hspace{0.2em}}}
\newcommand{\colorbullet}{{\color{\@themecolor} \textbullet}}
% Fixed label width keeps justification from stretching the bullet-to-text gap.
\newcommand{\coloredbullet}{%
    \par\noindent\hangindent=1.15em\hangafter=1\relax
    \makebox[1.15em][l]{\colorbullet}\ignorespaces
}
\newcommand{\coloredbullettabbed}{%
    \par\noindent\hangindent=2.65em\hangafter=1\relax
    \hspace*{1.5em}\makebox[1.15em][l]{\colorbullet}\ignorespaces
}

\newcommand{\nestedbullet}[1]{%
    \ifnum#1=1\relax\coloredbullettabbed\else
    \par\noindent\hangindent=\dimexpr1.15em+1.5em*#1\relax\hangafter=1\relax
    \hspace*{\dimexpr1.5em*#1\relax}\makebox[1.15em][l]{\colorbullet}\ignorespaces
    \fi
}

% Edit section styles
\titleformat{\section}      % Customise the \section command 
  {\large\bfseries\scshape\raggedright\color{\@themecolor}} % Make the \section headers large (\Large),
                               % small capitals (\scshape) and left aligned (\raggedright)
  {}{0em}                      % Can be used to give a prefix to all sections, like 'Section ...'
  {\ruleafter}                           % Can be used to insert code before the heading

\titlespacing*{\section}{-1pt}{-10pt}{0pt}

% Textview commands
\newcommand{\experience}[2]{%
  \mbox { \hspace{1em} \scshape \textbf{#1} }%
}

\newcommand{\datetext}[1]{%
{\itshape  \footnotesize \mdseries  \color{black} #1 } 
}

\newcommand{\datetextbold}[1]{%
{\footnotesize \mdseries  \color{black} \textbf{#1} } 
}

\newcommand{\datedexperience}[2]{%
  \begin{small} \mbox { \textbf{#1} } \end{small} \hfill \datetextbold{#2}\\[0.01cm] %
}

\newcommand{\explanation}[2]{%
    \mbox { \footnotesize \emph{#1}} \hfill \datetext{#2}\\[0.01cm] %
}

\newcommand{\explanationdetail}[1]{%
    \hspace*{1.2em}\begin{minipage}{0.95\linewidth}\small\raggedright #1 \end{minipage} \\[0.1cm]
}

\newcommand\createskill[2]{%
    \textbf{#1} & #2
}

\newcommand\createskills[1]{%
\explanationdetail{
  \footnotesize\begin{tabular}{@{}l >{\raggedright\arraybackslash}p{0.72\linewidth}@{}}
    \makeatletter
    \@for\thisitem:=#1\do{\thisitem\\[0.1cm]}
    \makeatother
    \end{tabular}
}
}
