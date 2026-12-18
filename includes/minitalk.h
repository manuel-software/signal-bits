/* ************************************************************************** */
/*                                                                            */
/*                                                        :::      ::::::::   */
/*   minitalk.h                                         :+:      :+:    :+:   */
/*                                                    +:+ +:+         +:+     */
/*   By: msousa <msousa@student.42.fr>              +#+  +:+       +#+        */
/*                                                +#+#+#+#+#+   +#+           */
/*   Created: 2021/10/29 15:16:34 by msousa            #+#    #+#             */
/*   Updated: 2021/11/19 16:36:21 by msousa           ###   ########.fr       */
/*                                                                            */
/* ************************************************************************** */

#ifndef MINITALK_H
# define MINITALK_H

/* The server acknowledges every bit; the client gives up after this long */
# define ACK_TIMEOUT_US 5000000
# define ACK_POLL_US 10

# include <sys/types.h>
# include <signal.h>
# include "libft.h"

typedef struct sigaction	t_sigaction;

#endif
