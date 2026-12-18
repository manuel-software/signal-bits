/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   server.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: msousa <msousa@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2021/11/11 18:50:03 by msousa            #+#    #+#             */
/*   Updated: 2021/11/19 16:36:48 by msousa           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minitalk.h"

/* Last bit received, as (sender pid << 1) | bit, or 0 when none is pending.
** The handler only stores it; main does the work and sends the ack. */
static volatile sig_atomic_t	g_signal = 0;

static char	*extend_string(char *str, char c)
{
	char	*result;
	int		length;

	length = 0;
	result = NULL;
	if (str)
		length = ft_strlen(str);
	result = (char *)malloc(sizeof(char) * (length + 2));
	if (result)
	{
		result = ft_memcpy(result, str, length);
		ft_bzero(result + length, 2);
		*(result + length) = c;
	}
	if (str)
		free(str);
	return (result);
}

static void	handle_sigusr(int signal, siginfo_t *info, void *context)
{
	(void)context;
	g_signal = (info->si_pid << 1) | (signal == SIGUSR2);
}

static void	reset(pid_t *sender, pid_t pid, char **string, int *bits)
{
	free(*string);
	*string = NULL;
	*bits = 0;
	*sender = pid;
}

/* Adds one bit from pid; returns TRUE when a whole message has arrived.
** A new sender pid starts a new message. */
static t_bool	receive_bit(pid_t pid, int bit)
{
	static pid_t			sender = 0;
	static int				bits = 0;
	static char				*string = NULL;
	static unsigned char	c = 0;

	if (pid != sender)
		reset(&sender, pid, &string, &bits);
	c = (c << 1) | bit;
	if (++bits < 8)
		return (FALSE);
	bits = 0;
	if (c)
	{
		string = extend_string(string, c);
		c = 0;
		return (FALSE);
	}
	ft_putendl(string);
	reset(&sender, 0, &string, &bits);
	return (TRUE);
}

/* Signals stay blocked except inside sigsuspend, so each bit is handled
** and acknowledged before the next one can arrive */
int	main(void)
{
	t_sigaction	sa;
	sigset_t	block;
	sigset_t	old;
	int			received;

	ft_bzero(&sa, sizeof(sa));
	sa.sa_flags = SA_SIGINFO;
	sa.sa_sigaction = handle_sigusr;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	sigemptyset(&block);
	sigaddset(&block, SIGUSR1);
	sigaddset(&block, SIGUSR2);
	sigprocmask(SIG_BLOCK, &block, &old);
	ft_printf("PID: %d\n", getpid());
	while (TRUE)
	{
		while (!g_signal)
			sigsuspend(&old);
		received = g_signal;
		g_signal = 0;
		kill(received >> 1,
			ft_ternary(receive_bit(received >> 1, received & 1),
				SIGUSR2, SIGUSR1));
	}
}
