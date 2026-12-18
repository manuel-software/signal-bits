/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   client.c                                           :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: msousa <mlrcbsousa@gmail.com>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2021/11/11 18:50:03 by msousa            #+#    #+#             */
/*   Updated: 2021/11/18 15:53:12 by msousa           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#include "minitalk.h"

/* Signal that acknowledged the last bit: 0 while still waiting */
static volatile sig_atomic_t	g_ack = 0;

static void	usage(void)
{
	ft_putendl(NULL);
	ft_putendl("Usage: ./client <pid> <message>");
	ft_putendl(NULL);
	ft_putendl("   - pid    	   Server PID");
	ft_putendl("            	   positive int");
	ft_putendl(NULL);
	ft_putendl("   - message     Message to be sent to Server.");
	ft_putendl("                 string");
	ft_putendl(NULL);
	exit(EXIT_FAILURE);
}

static void	handle_ack(int signal)
{
	g_ack = signal;
}

/* Sends one bit, then waits until the server acknowledges it */
static void	send_bit(pid_t pid, int bit)
{
	long	waited;

	g_ack = 0;
	if (kill(pid, ft_ternary(bit, SIGUSR2, SIGUSR1)) < 0)
	{
		ft_putendl_fd("Error while trying to send signal!", STDERR);
		exit(EXIT_FAILURE);
	}
	waited = 0;
	while (!g_ack && waited < ACK_TIMEOUT_US)
	{
		usleep(ACK_POLL_US);
		waited += ACK_POLL_US;
	}
	if (g_ack)
		return ;
	ft_putendl_fd("Error: server did not answer!", STDERR);
	exit(EXIT_FAILURE);
}

/* Accepts only 1 to INT_MAX: 0 and negative PIDs signal process groups */
static pid_t	parse_pid(char *str)
{
	long	pid;
	int		digits;

	pid = 0;
	digits = 0;
	while (ft_isdigit(str[digits]) && digits < 11)
		pid = pid * 10 + str[digits++] - '0';
	if (!digits || str[digits] || pid <= 0 || pid > INT_MAX)
		return (0);
	return ((pid_t)pid);
}

int	main(int argc, char *argv[])
{
	pid_t		pid;
	char		*str;
	int			bit;
	t_sigaction	sa;

	pid = 0;
	if (argc == 3)
		pid = parse_pid(argv[1]);
	if (!pid)
		usage();
	ft_bzero(&sa, sizeof(sa));
	sa.sa_handler = handle_ack;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	str = argv[2];
	while (TRUE)
	{
		bit = 0;
		while (bit < 8)
			send_bit(pid, (unsigned char)*str & (128 >> bit++));
		if (!*str++)
			break ;
	}
	return (0);
}
