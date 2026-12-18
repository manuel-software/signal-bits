# **************************************************************************** #
#                                                                              #
#                                                         :::      ::::::::    #
#    Makefile                                           :+:      :+:    :+:    #
#                                                     +:+ +:+         +:+      #
#    By: msousa <msousa@student.42.fr>              +#+  +:+       +#+         #
#                                                 +#+#+#+#+#+   +#+            #
#    Created: 2021/10/29 15:00:20 by msousa            #+#    #+#              #
#    Updated: 2021/11/19 16:35:52 by msousa           ###   ########.fr        #
#                                                                              #
# **************************************************************************** #

CFLAGS	= -Wall -Wextra -Werror
LINKS		= -Llibft -lft
CC			= gcc
RM			= rm -f
INC			= -Iincludes -Ilibft/include
OBJ			= ${SRC:.c=.o}
SRC			= srcs/server.c srcs/client.c
BIN			= server client

NAME		= minitalk

${NAME}:	${BIN}

server:		srcs/server.o
					${MAKE} -C libft
					${CC} ${CFLAGS} srcs/server.o ${LINKS} -o $@

client:		srcs/client.o
					${MAKE} -C libft
					${CC} ${CFLAGS} srcs/client.o ${LINKS} -o $@

%.o:%.c
					${CC} ${CFLAGS} ${INC} -c $< -o $@

all:			${NAME}

bonus:		all

style:
					-norminette $$( find . -type f \( -name "*.c" -or -name "*.h" \) )

clean:
					${MAKE} clean -C libft
					${RM} ${OBJ}

fclean:		clean
					${RM} ${BIN}

re: 			fclean all

test:			${NAME}  ## real messages between ./server and ./client
					tests/messages.sh
					tests/run.sh

web:			## browser visualiser (TypeScript port of the protocol)
					cd web && npm ci && npm run build

docs:			web  ## docs site in site/ (visualiser at /demo/)
					cd website && npm ci && npm run build
					rm -rf site && cp -r website/out site

docs-serve:	web  ## live-reload docs at http://localhost:3000
					cd website && npm ci && npm run dev

e2e:			docs  ## Playwright on the built site (SITE_URL=... for the live one)
					cd web && npx playwright test

libft-sync:	## vendor libft release V (make libft-sync V=2.1.0); never edit libft/ by hand
					sh libft/sync.sh ${V}

help:			## list targets
					@grep -E '^[a-z0-9-]+:.*##' Makefile | sed 's/:.*##/\t/' | expand -t 14

.PHONY : 	all clean fclean re bonus test web docs docs-serve e2e libft-sync help
